import {Shapes} from './craft.js'
import {windAt} from './wind.js'
import {vec,sin,cos,tau,clamp,smooth,uniforms,waveGLSL} from './land.js'

// One folded willow blade falls in the leading gust, turns over once and
// floats down the narrow channel. The landing mark stays where it touched.
export function willowDrift(scene){
  const blade=new Shapes()
  const edge=[.002,.018,.028,.033,.031,.024,.014,.001]
  for(let i=0;i<edge.length;i++){
    const f=i/(edge.length-1),x=(f-.5)*.297
    const z=.016*sin(f*Math.PI),y=.011*cos(tau*f)
    blade.pt(vec(x,y,z-edge[i]),0xbdba33)
    blade.pt(vec(x,y+.009,z),0xffdd55)
    blade.pt(vec(x,y-.002,z+edge[i]),0xe7c533)
    if(i){
      const k=i*3
      for(let j=k-3;j<k-1;j++){
        blade.tri(j,j+1,j+3)
        blade.tri(j+1,j+4,j+3)
      }
    }
  }
  blade.stem([[-.174,.014,-.008],[-.13,.013,.002],[-.035,.003,.014]],[.004,.003,.001],0xab8424,3)
  const leaf=blade.finish(scene,{name:'柳叶 · 随风入水',lightness:1.46,flat:.37})
  const m=leaf.material
  m.vertexShader=m.vertexShader.replace('void main() {',waveGLSL+'\nvoid main() {')
    .replace('wn=(normalMatrix','world.y+=wave(world.xz*vec2(1.,.73))*(1.-smoothstep(.028,.15,world.y));wn=(normalMatrix')
  const x=-.81,z=-3.67,duration=2.83
  const mark=uniforms.dipMarks.value[4]
  mark.set(x,z,10,.427)
  leaf.rotation.order='YZX'
  return t=>{
    const u=(t+.58)%10
    mark.z=(u-duration+10)%10
    const f=clamp(u/duration),wet=clamp((u-duration)/5.73)
    const wind=windAt(-2.14,-4.39,2.57,t*tau*.1)
    const flutter=sin(f*Math.PI)*(.66+.34*wind)
    const rock=sin(f*4.4*Math.PI+.31)*flutter
    const flight=1-smooth(f)
    const drift=smooth(wet)
    const size=smooth(u/.42)*(1-smooth((u-8.07)/.63))
    leaf.visible=size>.001
    leaf.scale.setScalar(size)
    leaf.position.set(x-1.33*flight+.32*rock+.95*drift,
      .015+2.51*(1-f**1.33)+.137*rock-.144*smooth((u-7.84)/.68),
      z-.72*flight+.261*flutter*cos(4.4*Math.PI*f)+1.33*drift)
    leaf.rotation.y=-.48+tau*flight+.45*rock-.94*drift
    leaf.rotation.z=.46*rock+.38*flight+.036*sin(tau*3*wet)
    leaf.rotation.x=tau*flight+.74*rock+.092*sin(tau*wet*5)
  }
}
