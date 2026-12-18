import {listen} from './marshEvents.js'
import * as T from 'three'
import {vec,cos,sin,tau,Z_SCALE,uniforms} from './land.js'
import {travel,step} from './rhythm.js'
import {Shapes} from './craft.js'

function mallard(scene,male,index){
  const root=new T.Group(),neck=new T.Group()
  const wings=new Shapes(),head=new Shapes(),eyes=new Shapes()
  scene.add(root);root.add(neck)
  root.scale.setScalar(male?1.08:.98)
  const white=0xfff9dd,headColor=male?0x0c6857:0xb48451,wing=male?0xcdd1bf:0x8c5a37
  wings.oval([0,.094,0],[.338,.172,.168],male?0xe8e5d1:0xc6955e,3,0,0,-.064,.17)
  wings.oval([.175,.134,0],[.191,.178,.149],male?0x995035:0xb58048,3)
  wings.stem([[-.14,.106,0],[-.31,.15,0],[-.43,.195,0]],[[.13,.137],[.084,.095],[.013,.032]],male?0x2c3741:0x644732,8)
  for(const s of [-1,1]){
    wings.oval([-.082,.158,.092*s],[.251,.103,.091],wing,2,0,0,-.112)
    wings.oval([-.14,.138,.171*s],[.117,.036,.014],white,2,0,0,-.07)
    wings.oval([-.141,.138,.179*s],[.097,.027,.011],0x2c556e,1)
    if(!male)for(let k=0;k<5;k++){
      wings.oval([-.191+k*.054,.192,.163*s],[.022,.013,.012],0x644531,1,0,0,.24)
    }
  }
  const footpads=[]
  for(const side of [-1,1]){
    const paddle=new Shapes()
    paddle.stem([[0,0,0],[-.046,-.094,0],[-.082,-.113,.026*side]],[.015,.012,.009],0xdc8d32,5)
    for(const s of [-1,0,1])paddle.stem([[-.082,-.113,.026*side],[-.168,-.141,.026*side+.048*s]],[.014,.008],0xf89c38,5)
    paddle.pt(vec(-.082,-.113,.026*side),0xd88438)
    paddle.pt(vec(-.163,-.14,.026*side-.042),0xeca03b)
    paddle.pt(vec(-.163,-.14,.026*side+.042),0xf4b139)
    const i=paddle.b.length;paddle.tri(i-3,i-2,i-1)
    const leg=paddle.finish(root,{name:'绿头鸭 · 蹼',reflect:false,cast:false})
    leg.position.set(-.058,.002,side*.114)
    footpads.push({leg,side})
    head.oval([.205,.159,.042*side],[.018,.006,.008],0xa26432,1)
    head.stem([[.108,.129,.051*side],[.21,.125,.066*side],[.285,.123,.027*side]],[.005,.003,.002],0x974832,4)
  }
  wings.finish(root,{name:'浅汊 · 绿头鸭'})
  neck.position.set(.216,.213,0)
  head.oval([0,.071,0],[.107,.125,.088],headColor,2)
  head.oval([0,.057,0],[.116,.042,.092],male?white:0xdeac65,2)
  head.oval([.021,.183,0],[.144,.126,.128],headColor,3)
  head.oval([.177,.141,0],[.126,.034,.073],male?0xfbc049:0xf18e36,2,0,0,-.118)
  for(let s of [-1,1]){
    if(!male)head.oval([.036,.191,.115*s],[.106,.024,.008],0x53382e,2)
    eyes.oval([.067,0,.119*s],[.021,.021,.012],0x0d222b,2)
    eyes.oval([.074,.009,.129*s],[.006,.006,.004],white,1)
  }
  const eye=eyes.finish(neck,{name:'绿头鸭 · 眨眼',cast:false})
  eye.position.y=.202
  head.finish(neck,{name:'绿头鸭 · 头颈'})
  const listenForSplash=listen(3.34,.11+.083*index,1.72)
  const pose=t=>{
    const a=t*tau/10,b=a+.31*index
    const {angle,speed}=travel(t,1.61+index*.49,1.39,.93)
    const u=angle+index*.31+5.32
    const x=-1.78+.98*index+.409*cos(u)
    const z=Z_SCALE*(-7.04-.502*index+.206*sin(u))
    root.position.set(x,.011*sin(4*b)-.014,z)
    root.rotation.y=-Math.atan2(.206*Z_SCALE*cos(u),-.409*sin(u))
    root.rotation.order='YZX'
    root.rotation.z=.019*sin(3*b)+.013*speed*sin(12*angle+.4*index)
    root.rotation.x=.041*speed*sin(6*angle)+.024*cos(b*3)
    const graze=step((t+index*4.27)%10,3.82,1.968).arch
    const groom=step((t+index*2.215)%10,.066,1.49).arch
    neck.rotation.order='YXZ'
    neck.rotation.y=.29*cos(2*b+index)+1.89*groom
    neck.rotation.z=-.048-.06*sin(3*b)-1.156*graze-.48*groom
    neck.position.y=.205-.029*graze-.022*groom
    eye.scale.y=1-.99*Math.max(0,cos(2*b+.7))**88
    for(const {leg,side} of footpads){
      const phase=6*angle+(side<0?Math.PI:0)
      leg.rotation.z=.16-.58*speed*sin(phase)
      leg.rotation.x=side*(.29+.22*speed*cos(phase))
    }
    uniforms['duck'+index].value.set(x,z)
    const yaw=root.rotation.y
    uniforms.duckHeading.value[index].set(cos(yaw),-sin(yaw),speed,graze)
  }
  // Find the actual bill contact on the downstroke once per duck. A wave
  // continues to expand after the bird raises its head and swims away.
  const tip=vec()
  const peak=4.804-4.27*index
  let a=peak-.51,b=peak
  for(let i=0;i<13;i++){
    const t=(a+b)*.5
    pose(t)
    neck.localToWorld(tip.set(.297,.126,0))
    if(tip.y>.006)a=t
    else b=t
  }
  const mark=uniforms.dipMarks.value[index]
  mark.set(tip.x,tip.z,10,.54)
  return t=>{
    pose(t)
    mark.z=(t-b+10)%10
    const cue=listenForSplash(root.position.x,root.position.z,root.rotation.y)
    const free=1-uniforms.duckHeading.value[index].w
    neck.rotation.y+=.44*cue.turn*free
    neck.rotation.z+=.116*cue.alert*free
    neck.position.y+=.037*cue.alert*free
  }
}
export function floating(scene){
  const a=mallard(scene,true,0),b=mallard(scene,false,1)
  return t=>{a(t);b(t)}
}
