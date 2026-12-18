import * as T from 'three'
import {BOTTOM,geo,put,sin,cos,clamp,smooth} from './land.js'

// The cut is quiet: a damp cap, a wash of alluvial sand and a narrow dark
// foundation. The cap follows the actual shore, the bedding follows the lake.
export function banks(parent,rim){
  const positions=[],colors=[],tri=[]
  const levels=[0,.068,.114,.26,.386,.535,.632,.728,.825,.912,.961,1]
  const dry=[0x574344,0x765347,0x926547,0xad7c54,0xb4875c,0xc6996b,0xd5ab75,
    0xdfb67e,0xe7bf87,0xc59962,0x826341,0x536341]
  const wet=[0x324851,0x425050,0x58615b,0x777867,0x8e896c,0xa69f7a,0xb0ad82,
    0xb1b58a,0x98a581,0x72826b,0x436557,0x285e52]
  const n=levels.length
  for(let i=0;i<rim.length;i++){
    const [x,y,z,edge]=rim[i],base=positions.length/3
    const side=[.93,.82,1.,1.03][edge]
    const water=smooth((.13-y)/.98)
    const broad=.095*sin(.93*x+z*.88)+.054*sin(.64*x-1.44*z)+.021*cos(1.98*x+z*.69)
    const grain=.024*sin(4.31*x-2.74*z)+.014*cos(7.1*z+5.82*x)
    const cap=clamp(.26/(y-BOTTOM))
    for(let j=0;j<n;j++){
      const f=levels[j]
      const wave=broad+.036*cos(x*1.9+1.66*z+f*7.1)+grain*.44
      const level=f+f*(1-f)*wave
      const fade=smooth((f-.25)/.67)
      // Deeper terraces curve much less than the thin veneer on the shore.
      const w=(1-fade)*Math.min(level*1.81,(y-BOTTOM)*level)+
        fade*(y-BOTTOM)*(level+(1-level)*(.19-.28*cap))
      const pos=j===n-1?y:BOTTOM+w
      const c=new T.Color(dry[j]).lerp(new T.Color(wet[j]),water)
      if(j>=n-3)c.lerp(new T.Color(0x48654b),.49*smooth((y-.065)/.226))
      c.multiplyScalar(side*(.99+.052*cos(.92*x+1.37*z)+grain))
      positions.push(x,pos,z)
      colors.push(c.r,c.g,c.b)
      if(j){
        const a=base+j-1,b=(a+n)%(rim.length*n)
        tri.push(a,b,b+1,a,b+1,a+1)
      }
    }
  }
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,
    vertexShader:`
      varying vec3 earth;
      varying vec3 p;
      void main(){
        earth=color;
        p=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 earth,p;
      void main(){
        float u=p.x+p.z*1.37;
        float line=p.y+.055*sin(u*1.61)+.027*sin(u*3.02+.057*cos(7.3*u));
        float strata=.54*sin(7.3*line+.08*u)+.23*sin(23.7*line-.34*u)+.15*cos(39.1*line+1.4*sin(2.1*u));
        float vein=(1.-smoothstep(.018,.068,abs(line+2.61+.087*sin(.58*u))))*smoothstep(-.3,.87,cos(.86*u));
        float sand=1.-smoothstep(.0,.015,abs(line+2.74+.069*cos(u*.99)));
        float seam=smoothstep(-.27,.29,cos(.53*u))*.089*sand;
        vec3 c=earth*(1.+.073*strata+.11*vein+seam);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  })
  put(parent,geo(positions,colors,tri),material).name='洲岸 · 湿泥和冲积浅沙'
}
