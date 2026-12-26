// Optional standard ES6 module entry; classic script loading uses the
// WildsSurfaceArt namespace after WildsTextures, without any bundler.
import './procedural-textures.js'
import './procedural-surface-art.js'
const A=globalThis.WildsSurfaceArt
export default A
export const {generateLiquidTexture,prepareLiquidAnimation,prepareLiquidCanvasAnimation,
 sampleLiquid,generateDetailDecal,generateUIFrame,surfaceCanvas,drawNineSlice,
 clearSurfaceCache,surfaceCacheInfo}=A
