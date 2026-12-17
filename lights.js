import * as T from 'three'
const vec=(...args)=>new T.Vector3(...args)
// One orthographic light map, reused for all the color passes and independent of view.
const light=new T.OrthographicCamera(-16.9,16.9,16.0,-16.0,.15,69)
light.position.set(-16,26,-16);light.lookAt(0,0,-5)
light.updateMatrixWorld()
const lightweight=typeof matchMedia==='function' && matchMedia('(pointer: coarse)').matches && !new URLSearchParams(location.search).has('studio')
const sw=lightweight?1536:3072,sh=lightweight?1408:2816
const sunMap = new T.WebGLRenderTarget(sw,sh,{
  depthTexture:new T.DepthTexture(sw,sh,T.UnsignedIntType)
})
const projection=new T.Matrix4().multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)
const depthMat=new T.MeshDepthMaterial({side:T.DoubleSide})
const mirror=new T.OrthographicCamera()
const reflection=new T.WebGLRenderTarget(1024,640)
export const illumination={breeze:{value:0},sunDepth:{value:sunMap.depthTexture},sunProj:{value:projection},mirrorMap:{value:reflection.texture}}
const PLANAR=1,LIGHT=2
light.layers.set(LIGHT)
mirror.layers.set(PLANAR)
export function shade(obj,reflect=true,cast=true){
  if(reflect)obj.layers.enable(PLANAR)
  if(cast)obj.layers.enable(LIGHT)
  return obj
}
export const shadows=`
uniform highp sampler2D sunDepth;
uniform mat4 sunProj;
uniform float breeze;
vec3 daylight(vec3 color,vec3 point){
  float farBank=smoothstep(3.3,14.5,-point.z-.21*point.x);
  vec3 mist=vec3(.44,.78,.75);
  float cloud=.5+.5*sin(point.x*.78+point.z*.58+.46*sin(breeze));
  cloud*=.4+.6*smoothstep(-.8,.67,cos(point.z*.7+point.x*.45+.51*cos(breeze)));
  color*=vec3(1.)-vec3(.091,.053,.013)*cloud;
  float gold=smoothstep(.38,.97,sin(.82*point.x-.61*point.z+sin(.37*point.x)+.17*cos(breeze)));
  color+=vec3(.041,.032,.005)*gold*smoothstep(-.1,1.2,point.y)*color.g;
  return mix(color,mist,farBank*.119);
}
float sunlight(vec3 world){
  vec3 sc=(sunProj*vec4(world,1.)).xyz*.5+.5;
  sc.z-=.00050;
  vec2 size=vec2(${sw}.,${sh}.);
  vec2 uv=sc.xy*size-.5;
  vec2 offset=(floor(uv)+.5)/size;
  vec2 t=fract(uv);
  vec2 px=1./size;
  float a=step(sc.z,texture2D(sunDepth,offset).r);
  float b=step(sc.z,texture2D(sunDepth,offset+vec2(px.x,0.)).r);
  float c=step(sc.z,texture2D(sunDepth,offset+vec2(0.,px.y)).r);
  float d=step(sc.z,texture2D(sunDepth,offset+px).r);
  return mix(mix(a,b,t.x),mix(c,d,t.x),t.y);
}
`
let first=true
export function lightPass(renderer,scene,camera,t){
  illumination.breeze.value=t*Math.PI/5
  // Only static/dense foliage and major shapes cast. Blade motion uses a small phase offset.
  if(first || scene.userData.capture || Math.abs(t-(scene.userData.baked||0))>=.09){
    scene.userData.baked=t
    scene.overrideMaterial=depthMat
    renderer.setRenderTarget(sunMap)
    renderer.render(scene,light)
    scene.overrideMaterial=null
    first=false
  }
  const w= Math.min(renderer.domElement.width,lightweight?720:scene.userData.capture?2560:1536)
  const h= Math.min(renderer.domElement.height,lightweight?720:scene.userData.capture?1440:1280)
  reflection.setSize(w,h)
  mirror.projectionMatrix.copy(camera.projectionMatrix)
  mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
  mirror.position.copy(camera.position)
  mirror.position.y*=-1
  const target=camera.getWorldDirection(vec()).add(camera.position)
  target.y*=-1
  mirror.up.set(0,-1,0)
  mirror.lookAt(target)
  renderer.setRenderTarget(reflection)
  renderer.render(scene,mirror)
  renderer.setRenderTarget(null)
}
