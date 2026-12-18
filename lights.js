import * as T from 'three'
import {radiance} from './ecolight.js'

const vec=(...args)=>new T.Vector3(...args)
const coarse=typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches
export const portable=coarse&&!new URLSearchParams(location.search).has('studio')

// A low sun over the far bank. Material ramps, penumbra and specular ribbons all
// use this same world-space direction, including when viewed in the reflection.
const solar=vec(-.88,1,-.57).normalize()
const light=new T.OrthographicCamera(-15.25,15.25,13.75,-13.75,.5,51)
light.position.copy(solar).multiplyScalar(25).add(vec(0,.7,-5))
light.lookAt(0,.7,-5)
light.updateMatrixWorld()
const sw=portable?1664:3072,sh=portable?1472:2816
const depth=new T.DepthTexture(sw,sh,T.UnsignedIntType)
depth.compareFunction=T.LessEqualCompare
depth.minFilter=depth.magFilter=T.LinearFilter
const sunMap=new T.WebGLRenderTarget(sw,sh,{depthTexture:depth})
const sunProj=new T.Matrix4().multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)
const mirror=new T.OrthographicCamera()
const reflection=new T.WebGLRenderTarget(1024,640)
export const illumination={
  shoreLife:{value:Array.from({length:4},()=>new T.Vector4(0,0,.15,0))},volumeLight:{value:null},coverField:{value:null},breeze:{value:0},solar:{value:solar},sunDepth:{value:depth},sunProj:{value:sunProj},
  mirrorMap:{value:reflection.texture},mirrorPass:{value:0},mirrorSize:{value:new T.Vector2(1024,640)}
}
const PLANAR=1,LIGHT=2
light.layers.set(LIGHT)
mirror.layers.set(PLANAR)
export function shade(obj,reflect=true,cast=true){
  if(reflect)obj.layers.enable(PLANAR)
  if(cast)obj.layers.enable(LIGHT)
  return obj
}
export const shadows=`
${radiance}
uniform highp sampler2DShadow sunDepth;
uniform mat4 sunProj;
uniform vec3 solar;
uniform float breeze;
uniform float mirrorPass;
vec2 refractedLight(vec3 world){
  // Sample a distorted net on a plane perpendicular to the incident light.
  vec2 p=world.xz-world.y*solar.xz*.54;
  float t=breeze;
  p=vec2(p.x*.84+p.y*.36,-p.x*.36+p.y*.84)*6.1;
  vec2 q=p+.78*sin(p.yx*.78+vec2(t,-t))+.41*sin(p*1.23+vec2(t,-2.*t));
  float a=sin(q.x+t+sin(q.y*.46));
  float b=sin(q.y-.687*sin(q.x)-t);
  float c=sin(.63*q.x+.81*q.y+2.*t);
  float e=abs(a+.84*b+.34*c);
  float stretch=1.-smoothstep(.02,.205,e);
  float ribbon=.5+.5*sin(p.x*.37+p.y*.29+sin(p.y*.52+.19*cos(t)));
  return vec2(stretch*(.19+.81*ribbon),ribbon);
}

// Perspective haze builds in the reed beds across the water. A slow moving
// patch of shade crosses the large shapes, not individual noisy grass blades.
vec3 daylight(vec3 color,vec3 point){
  float nearGround=smoothstep(-.66,.29,point.y);
  float farBank=smoothstep(4.7,15.3,-point.z-.15*point.x);
  vec3 mist=vec3(.40,.74,.76);
  vec2 q=vec2(point.x*.54+point.z*.44,point.z*.54-point.x*.23);
  float field=sin(q.x+.62*cos(breeze))+cos(q.y+.33*sin(breeze)+.7*sin(q.x*.84));
  float drift=smoothstep(-1.,1.43,field);
  color*=vec3(.868,.916,.989)+vec3(.194,.133,.018)*drift;
  float left=smoothstep(-.30,.83,-point.x*.083-point.z*.048);
  color+=vec3(.033,.028,.009)*nearGround*left*smoothstep(.0,2.3,point.y);
  return mix(color,mist,farBank*(.081+.056*nearGround));
}

float sunlight(vec3 world){
  vec3 sc=(sunProj*vec4(world,1.)).xyz*.5+.5;
  sc.z-=.000265;
  vec2 px=vec2(1./${sw}.,1./${sh}.);
  float result=texture(sunDepth,sc)*.32;
  result+=.17*texture(sunDepth,sc+vec3(vec2(1.21,.52)*px,0.));
  result+=.17*texture(sunDepth,sc-vec3(vec2(1.21,.52)*px,0.));
  result+=.17*texture(sunDepth,sc+vec3(vec2(-.52,1.21)*px,0.));
  result+=.17*texture(sunDepth,sc-vec3(vec2(-.52,1.21)*px,0.));
  return result;
}
float diffuseShadow(vec3 world){
  float c=sunlight(world);
  if(c>.995||c<.005)return c;
  vec3 sc=(sunProj*vec4(world,1.)).xyz*.5+.5;
  sc.z-=.00035;
  vec2 px=vec2(2.7/${sw}.,2.7/${sh}.);
  return .68*c+.08*(texture(sunDepth,sc+vec3(px,0.))+texture(sunDepth,sc-vec3(px,0.))
          +texture(sunDepth,sc+vec3(px.x,-px.y,0.))+texture(sunDepth,sc+vec3(-px.x,px.y,0.)));
}
`

// Replay the real vertex program in the shadow pass. This keeps willow whips,
// feet and flexible seed heads aligned without reading from the active depth map.
const depthPrograms=new WeakMap()
function casterMaterial(material){
  if(depthPrograms.has(material))return depthPrograms.get(material)
  const caster=material.isShaderMaterial?new T.ShaderMaterial({
    uniforms:material.uniforms,defines:material.defines,vertexShader:material.vertexShader,
    fragmentShader:'void main(){gl_FragColor=vec4(0.);}',side:T.DoubleSide,
    vertexColors:material.vertexColors,colorWrite:false,depthTest:true,depthWrite:true
  }):new T.MeshDepthMaterial({colorWrite:false,side:T.DoubleSide})
  depthPrograms.set(material,caster)
  return caster
}
function collect(scene){
  const list=[]
  scene.traverse(obj=>{
    if(obj.isMesh&&obj.layers.test(light.layers)){
      list.push([obj,obj.material,casterMaterial(obj.material)])
    }
  })
  return list
}
let first=true,casters
const target=vec()
export function lightPass(renderer,scene,camera,t){
  illumination.breeze.value=t*Math.PI/5
  const minTime=portable?.0333:.014
  if(first||scene.userData.capture||Math.abs(t-scene.userData.baked)>=minTime){
    if(!casters)casters=collect(scene)
    scene.userData.baked=t
    try{
      for(const [mesh,,caster] of casters)mesh.material=caster
      renderer.setRenderTarget(sunMap)
      renderer.render(scene,light)
    }finally{
      for(const [mesh,mat] of casters)mesh.material=mat
      renderer.setRenderTarget(null)
    }
    first=false
  }
  const width=renderer.domElement.width,height=renderer.domElement.height
  const limit=portable?896:scene.userData.capture?2560:1728
  const factor=Math.min(1,limit/Math.max(width,height))
  const w=Math.max(2,Math.round(width*factor)),h=Math.max(2,Math.round(height*factor))
  reflection.setSize(w,h)
  illumination.mirrorSize.value.set(w,h)
  mirror.projectionMatrix.copy(camera.projectionMatrix)
  mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
  mirror.position.copy(camera.position)
  mirror.position.y*=-1
  camera.getWorldDirection(target).add(camera.position)
  target.y*=-1
  mirror.up.set(0,-1,0)
  mirror.lookAt(target)
  illumination.mirrorPass.value=1
  try{
    renderer.setRenderTarget(reflection)
    renderer.render(scene,mirror)
  }finally{
    illumination.mirrorPass.value=0
    renderer.setRenderTarget(null)
  }
}
