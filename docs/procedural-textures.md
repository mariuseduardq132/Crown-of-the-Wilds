# Original periodic procedural materials

The module is dependency-free. It generates source textures, not an installed
renderer or an automatic asset replacement. The game can decide where to use
them while preserving its existing artwork, gameplay and quality presets.

- Browser classic script: load `js/procedural-textures.js` once, then use
  `globalThis.WildsTextures`.
- Native ES module: `import { generateTexture, STYLE_CONFIG } from "./js/procedural-textures.mjs"`.
- Node: `const T = require("./js/procedural-textures.js")`.

```js
const T = globalThis.WildsTextures
const stone = T.generateArchitectureTexture("stone_wall", {
  seed: 184,
  resolution: 256,
  lightDirection: [-.45, -.6, .7],
  palette: { base: "#8c9186", accent: "#687645" }
})
// Prepare on load or a texture/quality change; never generate during a frame.
const stamp = T.textureCanvas("stone_wall", { seed: 184, resolution: 256 })
const litStamp = T.textureCanvas("stone_wall", { seed: 184, resolution: 256, lit: true })
```

## API

`STYLE_CONFIG` is a frozen global defaults object and is also on the API.
It holds seed (13719), resolution (256), lightDirection and eight-bit sRGB
palettes per material. No mutable global configuration is necessary; override
options at generation. Each material's palette has `base`, `dark`, `light`,
and `accent` colors. A direct partial palette or nested named palette is
accepted; values may be hex strings or RGB triplets. Seed is an integer or
string, resolution an integer in **16–512**. Light direction is a finite 3-vector
or `{x,y,z}`. Custom options are normalized before caching.

| Function | Contract |
|--|--|
| `periodicPerlin(x,y,period,seed)` / `perlin` | Gradient Perlin in lattice units, period positive integer (1–4096), signed result [-1,1]. Both axes repeat at period. |
| `fbm(x,y,period,seed,octaves=4)` | Weighted periodic octave noise; octaves 1–8. |
| `toroidalVoronoi(x,y,period,seed)` / `voronoi` | Nearest/second nearest feature distances `f1,f2`, nearest local bisector distance `edge`, stable wrapped cell `id`, vector to nearest feature `dx,dy`. Distances in lattice units. |
| `sampleMaterial(material,u,v,options)` | UV sample repeating at 1 in each axis; returns unlit `color` RGB and normalized `height`. |
| `generateTexture(material,options)` | Any one of the seven listed terrain/architecture materials. |
| `generateTerrainTexture(type,options)` | grass, dirt, sand, snow. |
| `generateArchitectureTexture(type,options)` | stone_wall (warped Voronoi, recessed mortar, subtle moss/fissures), wood_planks (joints, anisotropic grain, knots), brick (staggered courses, chipped edges, recessed mortar). |
| `deriveNormalMap(heightMap,width,height,strength=2.5)` / `normalFromHeight` | Float32Array height input; wrapped central-difference normals in RGBA, +Z encoded as blue. Relative sample spacing preserves comparable relief across resolutions. |
| `createImageData(data,width,height)` | Uint8ClampedArray input of length width×height×4. Real ImageData if supported, compatible object in Node. |
| `shadeAlbedo(albedo,normal,lightDirection)` | Optional restrained directional Canvas shading, preserves alpha and does not alter albedo. Not a PBR shader. |
| `textureCanvas(material,options,doc=document)` | Cached albedo canvas, or lit if options.lit=true. |
| `clearTextureCache()` / `getTextureCacheInfo()` | Clear or inspect the generated-buffer LRU. |

Outputs: `{material, seed, width, height, albedo, heightMap, normal, normalMap, lit}`.
`albedo`, `normal` (same object as normalMap), and `lit` are RGBA ImageData;
`heightMap` is Float32Array in 0..1. The albedo is unlit, and the optional
`lit` channel is a separate compositing convenience. Samples are pixel
centers, so the first and last texels represent adjacent points across the
period, not artificially duplicated texels. Central differences wrap.

Treat cached output arrays as read-only or copy them before editing. The LRU
retains no more than 24 entries / 16 MiB of texture buffers (16 bytes per
pixel; 1 MiB per 256², 4 MiB per 512²). Weak per-document Canvas caches follow
the generated texture lifetime; consumer-held references can persist.
A Canvas adds one RGBA backing buffer per requested channel. Prefer 128/256
where appropriate on phones; 512 can be prepared incrementally off the
animation path. There is no time-based noise or random access to game RNG.

Tests verify negative-coordinate periodicity and seam-adjacent derivatives,
per-material stable UV, normalized height, valid normals, deterministic
regeneration, immutable defaults, byte eviction, browser/Node/ESM exports.
