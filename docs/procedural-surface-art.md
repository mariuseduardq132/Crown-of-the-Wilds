# Procedural surface art
The module is optional and has no DOM side effects or generated pixels on load.
In a classic script page, load `js/procedural-textures.js` first and then
`js/procedural-surface-art.js`; call the `WildsSurfaceArt` namespace. An ES6
module entry (`js/procedural-surface-art.mjs`) provides equivalent named exports.
Node CommonJS uses the same API.

## Material outputs
- `generateLiquidTexture('water'|'lava', phase=0, options={})` returns the
  quantized frame as `{width,height,seed,material,albedo,heightMap,normal,emissive,phase,frame,frames}`.
  Phase is a turn, not seconds: 0 and 1 match. Lava crust geometry is static
  and its emissive fissures pulse; water's two warped periodic cellular
  caustic fields drift in opposite directions. The RGBA maps are tileable.
- `generateDetailDecal('cracks'|'moss_patch'|'blood_or_slime'|'slime', options={})`
  returns RGBA albedo, height and normal maps with zero-alpha edges. The
  blood_or_slime identifier intentionally creates non-graphic fantasy slime.
- `generateUIFrame(width,height,'parchment'|'metal',options={})` also returns
  `slice={top,right,bottom,left,center}` for fixed corners/edges. Parchment
  is filled; metal has transparent center by default. Override
  `fillCenter:true|false` as needed. Width/height are clamped to 32–1024.

The central `STYLE_CONFIG.seed` supplies the default. Options accept numeric
or string `seed`, `resolution` (16–512; liquid and decal default 128),
`frames` (2–24; default 12) and optional color `palette` as named groups or
direct hex/RGB triplets. The RGBA properties are real browser ImageData or
compatible Node values; heightMap is a Float32Array in [0,1]. Treat cached
arrays as read-only.

## Animation and rendering
Prepare outside the simulation/render loop:
`const water=WildsSurfaceArt.prepareLiquidCanvasAnimation('water',{resolution:128,frames:12});`
Then `water.frameAt(elapsedSeconds / 5)` only retrieves a precomputed canvas.
Use `prepareLiquidAnimation` if the renderer needs all typed array maps.
Do not repeatedly call the raw generator from the animation loop. Texture
LRU is bounded to 64 entries / 16 MiB, canvas LRU to 16 entries / 8 MiB;
prepared plans hold their own frame references. Only the selected frame
needs rendering; honor reduced-motion by selecting phase zero.

For static UI:
`const frame=WildsSurfaceArt.generateUIFrame(128,96,'metal');`
`const source=WildsSurfaceArt.surfaceCanvas(frame);`
`WildsSurfaceArt.drawNineSlice(ctx,source,frame.slice,x,y,width,height);`
The helper draws up to nine non-overlapping pieces and scales fixed slices
down if target dimensions are too small.

Verification: `node --test tests/procedural-surface-art.test.cjs`. Optional native RGBA contact sheet and one-time precompute benchmark: `node tests/procedural-surface-preview.cjs` then `python tests/procedural-surface-preview.py` (Pillow only for QA, not runtime).
This module is not yet wired into the existing game renderer or published.
