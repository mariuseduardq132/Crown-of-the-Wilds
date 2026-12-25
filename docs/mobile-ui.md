# Mobile landscape
The installed app requests landscape via the manifest. On touch screens the game also requests a browser orientation lock. If unavailable, portrait screens render the game clockwise and invert pointer coordinates on the battlefield and minimap. Rotation cancels current drag and pinch gestures. Reduced motion disables the menu flight and entrance effects on load.

Run node build/mobile.cjs then python3 tests/phone.py and python3 tests/mobile_offline.py. Chromium touch emulation covers 360×800, 402×874 and short landscape layouts. Physical iOS Safari, installed iPhone and Samsung Internet orientation lock, notch clearance and keyboard interaction still require device verification.
