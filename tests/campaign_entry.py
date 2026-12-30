"""Exercise the normal campaign button on fresh and returning test profiles."""
def start_campaign(page, *, touch=False):
    press = page.tap if touch else page.click
    press('#start')
    if page.is_visible('#playerWelcome[open]'):
        press('#playerSkipName')
