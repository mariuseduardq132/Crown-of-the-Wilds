"""Real game HUD geometry and pointer/keyboard checks (Chromium/WebKit CI).

Usage: python tests/resource-hud-browser.py chromium|webkit
No physical iPhone or FPS claim; tests CSS layout at representative viewports.
"""
import functools, http.server, os, sys, tempfile, threading
from pathlib import Path
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Server(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Server,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)+'/'
cases=[('desktop',1280,720,False),('iPhone-landscape',844,390,True),('compact-landscape',667,375,True),('iPhone-rotated',390,844,True),('desktop-portrait',375,667,False)]
def validate(t):
    return t.evaluate("""()=>{
      const buttons=[...document.querySelectorAll('#game header button')];
      const cards=[...document.querySelectorAll('#game header #gold b')];
      const objective=document.querySelector('#objective');
      const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}};
      const intersects=(a,b)=>a.x<b.x+b.w-.5&&a.x+a.w>b.x+.5&&a.y<b.y+b.h-.5&&a.y+a.h>b.y+.5;
      const all=[...buttons,...cards,objective].map(rect);
      const overlaps=all.flatMap((a,i)=>all.map((b,j)=>i<j&&intersects(a,b)?[i,j]:null).filter(Boolean));
      const ctr=buttons.map(b=>{const c=getComputedStyle(b);return {center:c.justifyContent==='center'&&c.alignItems==='center',w:b.offsetWidth,h:b.offsetHeight}});
      return {overlaps,ctr,counts:cards.length,resources:cards.map(b=>b.textContent),titles:cards.map(b=>b.title),nums:cards.map(b=>getComputedStyle(b.querySelector('span')).fontVariantNumeric),
        minRates:cards.map(b=>parseFloat(getComputedStyle(b.querySelector('em')).fontSize)),
        motion:buttons.map(b=>getComputedStyle(b).transitionDuration)};
    }""")
with sync_playwright() as p:
    browser=getattr(p,sys.argv[1]).launch()
    for name,w,h,touch in cases:
        ctx=browser.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch,reduced_motion='reduce')
        t=ctx.new_page()
        t.goto(url,wait_until='domcontentloaded')
        start_campaign(t)
        t.locator('.flag').first.click()
        if t.is_visible('#awakening'):t.locator('#awakening .omit').click()
        t.locator('.pin.active').click()
        if t.is_visible('#awakening'):t.locator('#awakening .omit').click()
        if t.is_visible('#lesson'):t.locator('#lesson .lessonTop button[aria-label="Exit tutorial"]').click()
        t.wait_for_selector('#game #gold b:nth-child(2)')
        t.wait_for_function('()=>ground&&woodland.naturalWidth&&keeps.naturalWidth')
        r=validate(t)
        assert not r['overlaps'],(name,r)
        assert r['counts']==2 and all(x['center'] for x in r['ctr']), (name,r)
        assert len({(x['w'],x['h']) for x in r['ctr']})==1,(name,r)
        if touch:assert all(min(x['w'],x['h'])>=28 for x in r['ctr']),(name,r)
        assert all('tabular-nums' in x for x in r['nums']),(name,r)
        assert all('+' in x and '/s' in x for x in r['resources']),(name,r)
        assert 'Coins' in r['titles'][0] and 'Mana' in r['titles'][1],(name,r)
        t.locator('#pause').click()
        assert t.evaluate('()=>paused') is True
        t.locator('#pause').click()
        assert t.evaluate('()=>paused') is False
        t.locator('#game header [data-action="a9"]').click()
        assert t.locator('#options').is_visible()
        t.locator('#options [data-action="a6"]').click()
        if os.environ.get('WILDS_HUD_SCREENSHOTS'):
            out=Path(os.environ['WILDS_HUD_SCREENSHOTS'])
            out.mkdir(parents=True,exist_ok=True)
            t.screenshot(path=str(out/(name+'.png')))
        print('PASS',name,r['ctr'],r['resources'],flush=True)
        ctx.close()
    browser.close()
