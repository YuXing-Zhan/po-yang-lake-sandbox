import * as T from 'three'
import {vec,cos,sin,tau,Z_SCALE,uniforms} from './land.js'
import {travel} from './rhythm.js'
import {Shapes} from './craft.js'

function mallard(scene,male,index){
  const root=new T.Group(),neck=new T.Group()
  const wings=new Shapes(),head=new Shapes()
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
  wings.finish(root,{name:'浅汊 · 绿头鸭'})
  neck.position.set(.216,.213,0)
  head.oval([0,.071,0],[.107,.125,.088],headColor,2)
  head.oval([0,.057,0],[.116,.042,.092],male?white:0xdeac65,2)
  head.oval([.021,.183,0],[.144,.126,.128],headColor,3)
  head.oval([.177,.141,0],[.126,.034,.073],male?0xfbc049:0xf18e36,2,0,0,-.118)
  for(let s of [-1,1]){
    if(!male)head.oval([.036,.191,.115*s],[.106,.024,.008],0x53382e,2)
    head.oval([.067,.202,.119*s],[.021,.021,.012],0x0d222b,2)
    head.oval([.074,.211,.129*s],[.006,.006,.004],white,1)
  }
  head.finish(neck,{name:'绿头鸭 · 头颈'})
  return t=>{
    const a=t*tau/10,b=a+.31*index
    const {angle}=travel(t,1.61+index*.49,1.39,.93)
    const u=angle+index*.31+5.32
    const x=-1.78+.98*index+.409*cos(u)
    const z=Z_SCALE*(-7.04-.502*index+.206*sin(u))
    root.position.set(x,.011*sin(4*b)-.014,z)
    root.rotation.y=-Math.atan2(.206*Z_SCALE*cos(u),-.409*sin(u))
    root.rotation.z=.019*sin(3*b)
    neck.rotation.y=.49*cos(2*b+index)
    neck.rotation.z=-.06-.084*sin(3*b)-.48*Math.max(cos(2*b),0)**9
    uniforms['duck'+index].value.set(x,z)
  }
}
export function floating(scene){
  const a=mallard(scene,true,0),b=mallard(scene,false,1)
  return t=>{a(t);b(t)}
}
