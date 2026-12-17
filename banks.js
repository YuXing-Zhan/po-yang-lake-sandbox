import * as T from 'three'
import {BOTTOM,geo,put,sin,cos,PI,clamp} from './land.js'

// A shallow, unlabelled cut. A narrow damp edge connects the shore to the water.
// The strata share the ground mesh's shoreline so rotating the viewer shows no panels.
export function banks(parent,rim){
  const positions=[],colors=[],tri=[]
  const layers=[
    [0,0x755548,0x7c5a48],[.09,0xb5754c,0xc78651],[.27,0xd5985d,0xe3aa68],
    [.54,0xe6ae69,0xeeba73],[.72,0xffcf83,0xffda88],[.88,0xbd9353,0x795835]
  ]
  const n=layers.length*2
  for(let i=0;i<rim.length;i++){
    const [x,y,z]=rim[i],base=positions.length/3
    const edge=i/(rim.length/4)
    const factor=edge<1?.91:edge<2?.82:edge<3?1.04:.97
    const submerged=clamp(-y/.86)
    const v=.052*sin(1.49*x+.8*z)+.046*sin(.63*x-1.26*z)
    for(let j=0;j<layers.length;j++){
      const [f,low,high]=layers[j]
      for(let k=0;k<=1;k++){
        const t=k?(layers[j+1]?.[0]??1):f
        const sway=Math.sin(t*PI)*(v+.014*sin(3*x+z*2.5+t*5.))
        const pos=BOTTOM+(y-BOTTOM)*(t+sway)
        const c=new T.Color(k?high:low)
        const wetTone=new T.Color(j>3?0x577e6f:j>1?0x8d9370:0x82665b)
        c.lerp(wetTone,submerged*(.16+t*.62))
        c.multiplyScalar(factor*(1+.023*cos(1.13*x+1.67*z)))
        positions.push(x,pos,z)
        colors.push(c.r,c.g,c.b)
      }
      const a=base+2*j,b=(a+n)%(rim.length*n)
      tri.push(a,b,b+1,a,b+1,a+1)
    }
  }
  const mesh=geo(positions,colors,tri)
  put(parent,mesh,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})).name='洲岸 · 暖沙与浅泥'
}
