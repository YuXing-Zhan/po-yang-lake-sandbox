import {uniforms,clamp,smooth} from './land.js'

// A listener samples recent, real impact positions. Delays depend on
// distance. Re-evaluate from the event clock, including when time is scrubbed
// or the page was hidden, without accumulating movement every frame.
export function listen(radius,delay,hold){
  const state={alert:0,turn:0,dx:0,dz:0}
  function impact(x,z,yaw,px,pz,age,power){
    if(age<delay||age>hold+delay+.55)return
    const dx=px-x,dz=pz-z,d2=dx*dx+dz*dz
    if(d2>=radius*radius)return
    const d=Math.sqrt(d2),u=(age-delay-.057*d)/hold
    if(u<=0||u>=1)return
    const attack=smooth(u/.168)*(1-smooth((u-.31)/.69))
    const gain=power*(1-smooth((d/radius-.16)/.84))*attack
    if(gain<.00001)return
    const az=-Math.atan2(dz,dx)-yaw
    // Peripheral sounds are met by a small head turn within the neck's arc.
    const signed=Math.sin(az)
    const turn=signed*(1.32-.38*Math.cos(az))
    const w=gain*(1-state.alert)
    state.alert+=w
    state.turn+=w*turn
    state.dx+=w*dx/Math.max(.1,d)
    state.dz+=w*dz/Math.max(.1,d)
  }
  return (x,z,yaw=0)=>{
    state.alert=state.turn=state.dx=state.dz=0
    for(const p of uniforms.splashes.value)impact(x,z,yaw,p.x,p.y,p.z,p.w*(p.w<.8?.49:1))
    for(const p of uniforms.impulses.value)impact(x,z,yaw,p.x,p.y,uniforms.clockSec.value-p.z,.78)
    for(const p of uniforms.dipMarks.value)impact(x,z,yaw,p.x,p.y,p.z,p.w*.46)
    state.alert=clamp(state.alert)
    return state
  }
}
