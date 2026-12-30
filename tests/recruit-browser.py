"""Smoke the merged Recruit roster and scrolling in Chromium/WebKit CI."""
import functools,http.server,threading,sys
from pathlib import Path
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Server(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Server,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
with sync_playwright() as p:
    b=getattr(p,sys.argv[1]).launch()
    for name,w,h,touch in [('desktop',1280,720,False),('iPhone-landscape',844,390,True),('compact-landscape',667,375,True)]:
        ctx=b.new_context(viewport={'width':w,'height':h},is_mobile=touch,has_touch=touch)
        t=ctx.new_page()
        t.goto(url,wait_until='domcontentloaded')
        start_campaign(t);t.locator('.flag').first.click()
        if t.is_visible('#awakening'):t.locator('#awakening .omit').click()
        t.locator('.pin.active').click()
        if t.is_visible('#awakening'):t.locator('#awakening .omit').click()
        if t.is_visible('#lesson'):t.locator('#lesson .lessonTop button[aria-label="Exit tutorial"]').click()
        t.wait_for_function('()=>ground&&woodland.naturalWidth&&keeps.naturalWidth')
        t.evaluate("""()=>{session='Story';const a=nodes.find(a=>a.castle&&a.o===1);a.tier=3;stock[0]=999;run=false;sel=nodes.indexOf(a);openMarket(a);dirty=true;ui()}""")
        assert t.locator('#tabs button').count()==2
        assert t.locator('#tabs [data-mode=Realm]').count()==0
        assert t.locator('#shop .recruitHeading').count()==2
        assert t.locator('#shop button[data-kind=native]').count()==4
        assert t.locator('#shop button[data-kind=guild]').count()==5
        # National and guild squads are both actionable in the one tab.
        native=t.locator('#shop button[data-kind=native][data-role="0"]')
        guild=t.locator('#shop button[data-kind=guild][data-role="1"]')
        assert native.locator('canvas.recruitSeal').count()==1
        assert guild.locator('canvas.recruitSeal').count()==1
        assert guild.locator('small').inner_text().strip().endswith('×9')
        native_icon=native.locator('canvas.recruitSeal').evaluate('(c)=>c.toDataURL()')
        guild_icon=guild.locator('canvas.recruitSeal').evaluate('(c)=>c.toDataURL()')
        native.click()
        guild.click()
        # The card is a pixel-identical copy of the field's canonical seal.
        field_seals=t.evaluate("""()=>{
           const n=team.find(u=>u.o===1&&u.guard&&u.role===0),g=team.find(u=>u.o===1&&!u.guard&&u.i===1);
           return [n,g].map(u=>troopSeal(u,u.nation??u.banner??faction).toDataURL())
        }""")
        assert field_seals==[native_icon,guild_icon]
        assert t.evaluate('()=>team.filter(u=>u.o===1&&u.guard&&u.role===0).length')==9
        assert t.evaluate('()=>team.filter(u=>u.o===1&&!u.guard&&u.i===1).length')==9
        t.locator('#tabs [data-mode=Build]').click()
        assert t.locator('#shop button').count()==3
        assert t.locator('#shop .recruitHeading').count()==0
        assert t.locator('#shop canvas.recruitSeal').count()==0
        assert t.locator('#shop button>canvas').count()==3
        t.locator('#tabs [data-mode=Recruit]').click()
        assert t.locator('#shop button[data-kind=native]').count()==4
        assert t.locator('#shop button[data-kind=guild]').count()==5
        # The proper tower shows native support locked at I, enabled at II.
        t.evaluate("""()=>{const a=nodes.find(a=>a.tower);a.o=1;a.tier=1;sel=nodes.indexOf(a);openMarket(a);dirty=true;ui()}""")
        support=t.locator('#shop button[data-kind=native][data-role="4"]')
        assert support.count()==1 and support.is_disabled()
        t.evaluate('()=>{nodes[sel].tier=2;dirty=true;ui()}')
        assert not support.is_disabled()
        print('PASS',name,'merged recruitment; old tower tier/role rules preserved',flush=True)
        ctx.close()
    b.close()
