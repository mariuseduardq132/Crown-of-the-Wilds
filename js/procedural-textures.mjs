// Optional standard ES module entry. The game can also load the classic JS
// script once and use window.WildsTextures without a bundler.
import './procedural-textures.js'
const T=globalThis.WildsTextures
export default T
export const {STYLE_CONFIG,TERRAIN,ARCHITECTURE,MATERIALS,periodicPerlin,perlin,fbm,toroidalVoronoi,voronoi,
 normalizeOptions,sampleMaterial,createImageData,deriveNormalMap,normalFromHeight,shadeAlbedo,
 generateTexture,generateTerrainTexture,generateArchitectureTexture,textureCanvas,clearTextureCache,getTextureCacheInfo}=T
