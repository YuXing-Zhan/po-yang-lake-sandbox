import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { terrain, uniforms, vec, PI, tau, max, min, seedShapes,Z_SCALE,ground } from './land.js'
import { vegetation } from './flora.js'
import { irradiance } from './irradiance.js'
import { canopyField } from './ecolight.js'
import { sunlightVolume } from './sunmist.js'
import {flecks} from './flecks.js'
import {strand} from './strand.js'
import { lightPass } from './lights.js'
import { meadowPlants } from './meadow.js'
import { pavilion } from './pavilion.js'
import { woodland } from './woodland.js'
import { willows } from './willow.js'
import { cranes } from './cranes.js'
import { morning, insectsAndBirds } from './sky.js'
import { basin } from './basin.js'

import { breeze } from './breeze.js'
import { fauna } from './wildlife.js'
import { river } from './river.js'
import { floating } from './backwater.js'
import { marsh } from './shore.js'
const canvas=document.querySelector('canvas')
const capture=new URLSearchParams(location.search).has('studio')
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:capture,powerPreference:'high-performance'})
const compose=sunlightVolume(renderer)
const scene=new T.Scene(), lake=new T.Group()
scene.add(lake)
lake.scale.set(1,1,Z_SCALE)
const camera=new T.OrthographicCamera(-8,8,5,-5,.05,110)
const control=new OrbitControls(camera,canvas)
Object.assign(control,{enableDamping:true,dampingFactor:.11,rotateSpeed:.54,panSpeed:.72,zoomSpeed:.8,minZoom:.18,maxZoom:5.5,maxPolarAngle:PI*.488,minPolarAngle:.14})
const home=vec(0,.31,-5),eye=vec(.289,.646,1).normalize()
function fitCube(){return min((camera.top-camera.bottom)/16.97,(camera.right-camera.left)/26.95)}
function setLook(target,direction,zoom){
  control.enableDamping=false;control.update()
  control.target.copy(target)
  camera.position.copy(target).addScaledVector(direction.normalize(),44)
  camera.zoom=zoom;camera.updateProjectionMatrix();control.update();control.enableDamping=true
}
function reset(overview=capture){
  if(overview===true)setLook(home,vec(.338,.414,1),fitCube())
  else if(overview==='willow')setLook(vec(-3.6,2.28,-3.60),vec(.176,.223,1),1.79)
  else if(overview==='pavilion')setLook(vec(1.03,1.18,-12.14),vec(.30,.31,1),2.23)
  else if(overview==='lagoon')setLook(vec(-1.34,.135,-9.26),vec(.38,.49,1),1.79)
  else if(overview==='front')setLook(vec(-.12,-.61,4.11),vec(.053,.126,1),min((camera.right-camera.left)/21.38,1.05))
  else if(overview==='bay')setLook(vec(8.26,-.21,1.18),vec(1,.33,.35),1.35)
  else if(overview==='bank')setLook(vec(5.77,.68,-3.92),vec(-.08,.37,1),2.18)
  else if(overview==='porpoise')setLook(vec(-5.81,-.81,4.16),vec(.091,.155,1),2.0)
  else if(overview==='birds')setLook(vec(.21,.28,-4.11),vec(.28,1.13,1),min((camera.right-camera.left)/24.6,(camera.top-camera.bottom)/18.57))
  else setLook(vec(1.25,.285,1.53),eye,2.08)
}
reset()
const sun=new T.DirectionalLight(0xfff3d5,2.1)
sun.position.copy(uniforms.solar.value).multiplyScalar(13)
scene.add(sun,new T.HemisphereLight(0xfffee8,0x9bd1cf,1.81))
terrain(lake)
vegetation(lake)
seedShapes(46841)
willows(lake)
seedShapes(786012)
woodland(lake)
seedShapes(339186)
pavilion(lake)
seedShapes(21245491)
const poseBirds=cranes(scene)
morning(scene,lake)
const flight=insectsAndBirds(scene),flock=floating(scene)
const swim=basin(scene,lake)
const channel=river(scene,lake)
marsh(lake)
const wildlife=fauna(scene),air=breeze(scene)
seedShapes(2899)
for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  if(j>=2&&i>=1&&i<=2)continue
  vegetation(lake,[-10+i*5,-10.95+j*3.65])
}

seedShapes(73419)
meadowPlants(lake)
strand(lake)
flecks(scene)
uniforms.coverField.value=canopyField(lake)
uniforms.volumeLight.value=irradiance(lake,uniforms.solar.value)
function resize(w=canvas.clientWidth,h=canvas.clientHeight,scale=null){
  renderer.setPixelRatio(scale??min(2,max(1.35,devicePixelRatio),Math.sqrt(3600000/(w*h))))
  renderer.setSize(w,h,false)
  const aspect=w/h,extent=max(4.97,7.88/aspect)
  Object.assign(camera,{left:-extent*aspect,right:extent*aspect,top:extent,bottom:-extent})
  camera.updateProjectionMatrix()
}
resize()
const initial=({willow:'willow',pavilion:'pavilion',lagoon:'lagoon',cube:true,birds:'birds',front:'front',porpoise:'porpoise',bay:'bay',bank:'bank'})[location.hash.slice(1)]??capture
reset(initial)
window.addEventListener('resize',()=>{
  const framed=Math.abs(camera.zoom-fitCube())<.001&&control.target.distanceTo(home)<.02
  resize()
  if(framed)reset(true)
})
const keys=new Set()
let playing=true
window.addEventListener('blur',()=>keys.clear())
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey)return
  if(e.code==='KeyR'||e.code==='Digit1')reset(false)
  if(e.code==='KeyF'||e.code==='Digit3')reset(true)
  if(e.code==='KeyG'||e.code==='Digit2')reset('lagoon')
  if(e.code==='Digit4')reset('birds')
  if(e.code==='Digit5')reset('front')
  if(e.code==='Digit6')reset('porpoise')
  if(e.code==='Digit7')reset('bay')
  if(e.code==='Digit8')reset('bank')
  if(e.code==='Digit9')reset('willow')
  if(e.code==='Digit0')reset('pavilion')
  if(e.code==='Space'&&!e.repeat){playing=!playing;e.preventDefault()}
  keys.add(e.code)
})
window.addEventListener('keyup',e=>keys.delete(e.code))
const raycaster=new T.Raycaster()
const floor=new T.Plane(vec(0,1,0),0)
const walls=[[0,1,5],[1,0,10],[0,-1,15],[-1,0,10]].map(([x,z,h])=>new T.Plane(vec(x,0,z),-h))
function select(x,y){
  raycaster.setFromCamera(new T.Vector2(x/canvas.clientWidth*2-1,1-y/canvas.clientHeight*2),camera)
  const ray=raycaster.ray
  const p=ray.intersectPlane(floor,vec())
  if(p&&Math.abs(p.x)<=10&&Math.abs(p.z+5)<=10)return {p,water:ground(p.x,p.z/Z_SCALE)<-.02}
  for(const side of walls){
    if(ray.direction.dot(side.normal)>=-.0001)continue
    const pt=ray.intersectPlane(side,vec())
    if(pt&&pt.y<.54&&pt.y>-3.05&&Math.abs(pt.x)<10.001&&Math.abs(pt.z+5)<10.001)return {p:pt,side:side.normal}
  }
  return {}
}
function doubleTap(hit){
  if(camera.zoom>fitCube()*1.28){reset(true);return}
  if(!hit.p){reset(false);return}
  if(hit.side)setLook(hit.p,hit.side.clone().add(vec(.09,.13,.04)),1.55)
  else setLook(hit.p,eye,1.84)
}
let pointer=null,lastTap=null
canvas.addEventListener('pointerdown',e=>{
  pointer=e.isPrimary&&e.button===0?{x:e.clientX,y:e.clientY,id:e.pointerId,t:e.timeStamp}:null
  if(!pointer)lastTap=null
})
canvas.addEventListener('pointercancel',()=>{pointer=lastTap=null})
canvas.addEventListener('pointermove',e=>{
  if(pointer&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>7){pointer=lastTap=null}
})
canvas.addEventListener('pointerup',e=>{
  const first=pointer;pointer=null
  if(!first||first.id!==e.pointerId||e.timeStamp-first.t>390)return
  const hit=select(first.x,first.y)
  if(lastTap&&e.timeStamp-lastTap.t<366&&Math.hypot(first.x-lastTap.x,first.y-lastTap.y)<32){
    doubleTap(hit);lastTap=null;return
  }
  lastTap=first
  if(hit.water){
    const history=uniforms.impulses.value
    for(let k=history.length-1;k>0;k--)history[k].copy(history[k-1])
    history[0].set(hit.p.x,hit.p.z,time)
    uniforms.wake.value.copy(history[0])
  }

})
const bounds={lo:vec(-10.6,-3.1,-15.6),hi:vec(10.6,3.84,5.6)}
const offset=vec()
function move(dt){
  if(keys.size){
    const f=camera.getWorldDirection(vec());f.y=0;f.normalize()
    let xt=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))
    let yt=Number(keys.has('KeyW'))-Number(keys.has('KeyS'))
    const motion=vec().crossVectors(f,camera.up).multiplyScalar(xt).addScaledVector(f,yt)
    motion.y=Number(keys.has('KeyE'))-Number(keys.has('KeyQ'))
    motion.normalize().multiplyScalar(dt*4.6/Math.max(.57,camera.zoom))
    camera.position.add(motion);control.target.add(motion)
  }
  control.update()
  offset.copy(control.target).clamp(bounds.lo,bounds.hi).sub(control.target)
  control.target.add(offset);camera.position.add(offset)
}
let time=0,last=performance.now()
function render(t){
  time=t
  const cycle=t%10
  uniforms.clockSec.value=capture?cycle:t
  poseBirds(cycle);flight(cycle);swim(cycle);channel(cycle);flock(cycle);wildlife(cycle);air(cycle)
  scene.userData.capture=capture
  scene.userData.time=uniforms.clockSec.value
  lightPass(renderer,scene,camera,cycle)
  return compose(scene,camera,capture)
}
function animate(now){
  const dt=min(.06,max(0,(now-last)*.001));last=now;move(dt)
  if(!document.hidden)render(time+(playing?dt:0))
  requestAnimationFrame(animate)
}
if(capture)window.studio={render,resize,reset,camera,control}
else requestAnimationFrame(animate)
