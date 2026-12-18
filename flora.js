import * as T from 'three'
import {shadows,portable} from './lights.js'
import {breezeField,lakeWind} from './wind.js'
import {sin,cos,rand,abs,tau,surfaceAt,geo,uniforms,put,smooth,clamp,PI,Z_SCALE} from './land.js'

const col=s=>new T.Color(s)
function trodden(x,z){
  if(z< -9.23&&x>.32&&x<2.81){
    const line=1.183+.51*Math.max(0,-z-10)
    return smooth((Math.abs(x-line)-.378)/.238)
  }
  const d=(a,b,w,h)=>((x-a)/w)**2+((z-b)/h)**2
  if(x>3.7&&z<-2.28){
    const u=Math.min(d(4.53,-2.94,.93,.53),d(5.41,-3.17,.58,.55),
      d(8.42,-2.88,.68,.51),d(9.1,-2.77,.57,.42))
    return .24+.76*smooth((u-.46)/1.08)
  }
  return 1
}

export function vegetation(root,plot=null){
  const wide=!!plot
  const v=[],c=[],ii=[],wind=[]
  function vertex(x,y,z,color,b,gain=1){
    v.push(x,y,z);c.push(color.r*gain,color.g*gain,color.b*gain);wind.push(b)
    return wind.length-1
  }
  // Tapered ribbons. A flag bends from its root, then its upper part droops
  // back towards the bank. The two edges pick up different light.
  function blade(x,y,z,h,w,dir,lean,base,tip,bend,arch,fold){
    const dx=sin(dir),dz=cos(dir)
    const a=wind.length
    const segments=fold?5:wide||portable?2:3
    const mid=col(base).lerp(tip,.58)
    let u=x,l=z,b=y
    for(let j=0;j<segments;j++){
      const t=j/segments
      const f=t*(.36+.64*t),reach=lean*f
      u=x+dx*reach;l=z+dz*reach*.75
      b=y+h*t+arch*h*(4*t*(1-t))
      const turn=.46*t*sin(dir*2.3+x*2)
      const r=w*(.57+.57*sin(t*PI*1.075)-t*t*.32)
      const ux=(dz-turn*dx)*r,uz=(dx+turn*dz)*r*.74
      const color=j===0?base:j/segments>.64?tip:mid
      const s=t*t*bend*h
      vertex(u-ux,b,l+uz,color,s,.79+.09*dx)
      vertex(u+ux,b+.16*r,l-uz,color,s,1.13+.11*dz)
      if(j){
        const m=a+2*j
        ii.push(m-2,m-1,m,m-1,m+1,m)
      }
    }
    const end=vertex(x+lean*dx,y+h,z+lean*dz*.75,tip,h*bend,1.17)
    ii.push(end-2,end-1,end)
  }
  const count=wide?3540:22600
  for(let i=0;i<count;i++){
    const x=wide?plot[0]+rand()*5:rand()*9.96-4.98,z=wide?plot[1]+rand()*3.65:rand()*7.26-3.63
    if(wide&&(abs(x)<4.98&&z>-3.63||abs(x)>9.95||z>3.6||z<-10.9))continue
    const h=surfaceAt(x,z)
    if(h<.075+rand()*.045)continue
    const patch=sin(x*2+cos(z*3.9))+cos(z*3-x)+.26*sin(x*6.2-z*9)
    const grain=.24*sin(x*7.7-z*4.31+sin(x*6))+ .19*sin(x*11+z*12.6)
    const density=smooth((patch+grain+1.34)/2.61)
    const trail=trodden(x,z)
    if(trail<.14||rand()>(.43+.56*density)*(.57+.43*trail))continue
    const fringe=1-smooth((h-.08)/.125)
    const ht=(.063+.163*density)*(.59+rand()*.73)*(.74+.26*(1-fringe))*trail
    const veining=sin(.96*x+2.3*z+sin(z*2.6+x*2.7)),drape=.38*fringe+.21*veining+.4
    const bottom=col(0x186445).lerp(col(0x7d9f2e),density*.61)
    const top=col(0x3ab272).lerp(col(0xc7df4b),density*.83+rand()*.17).multiplyScalar(.78+rand()*.31)
    top.lerp(col(0x78c597),fringe*.32)
    if(wide)top.lerp(col(0x5fca92),.28*smooth((-z-3.5)/6.5))
    const blades=wide?4:6,phi=rand()*tau
    const area=wide?1.26:1.04
    for(let k=0;k<blades;k++){
      const a=phi+tau*(k+rand()*.59)/blades
      const dx=x+sin(a)*.019,dz=z+cos(a)*.015,base=surfaceAt(dx,dz)
      if(base<.029)continue
      const length=ht*(.63+rand()*.56)
      const arch=(.13+.37*drape)*(.51+.62*rand())
      const reach=length*(.37+.88*drape+.43*rand())
      const width=(.008+rand()*.011)*area*(.32+.68*trail)
      const angle=a+.55*veining+.56*cos(a)*sin(1.33*x-.91*z)
      blade(dx,base-.012,dz,length+.012,width,angle,reach,bottom,top,.84+.29*drape,arch,!portable&&k===0&&ht>.151)
    }
  }
  // Long translucent straps in sheltered water, kept back from the cut face.
  for(let i=0;i<(wide?94:458);i++){
    const x=wide?plot[0]+rand()*5:rand()*9.55-4.8,z=wide?plot[1]+rand()*3.65:rand()*6.97-3.55
    if(wide&&((x>-4.8&&x<4.75&&z>-3.55)||abs(x)>9.72||z>3.32||z<-10.69))continue
    const y=surfaceAt(x,z)
    if(y>-.46||sin(5*x+z)+cos(6*z)<-.3)continue
    for(let j=0;j<8;j++){
      const h=(.19+rand()*.55)*clamp(-y)
      blade(x,y-.014,z,h,.014+rand()*.025,rand()*tau,h*.64,col(0x054c4c),
        col(rand()<.3?0x83c849:0x25b98c),1.35,.14+rand()*.12,true)
    }
  }
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms,vertexColors:true,
  vertexShader:`attribute float bend;
    uniform float clockSec;
    uniform vec3 solar;
    uniform vec4 shoreLife[4];
    varying vec3 c;varying vec3 world;
    ${breezeField}
    void main(){
      float t=clockSec*.62831853;
      float gust=windAt(position.xz*vec2(1.,1.369863),position.y,t);
      vec3 p=flexPlant(position,bend,t,gust);
      if(position.x>3.68&&position.z< -1.97&&position.z> -3.91){
        for(int i=0;i<4;i++){
          vec2 dist=vec2(p.x,p.z*1.369863)-shoreLife[i].xy;
          float m=1.-smoothstep(.18,1.43,length(dist)/shoreLife[i].z);
          p.xz+=dist*m*bend;
          p.y-=bend*.46*m;
        }
      }
      vec3 n=(normalMatrix*normal)*mat3(viewMatrix);
      float facing=abs(dot(n,solar));
      float shift=(p.x-position.x)*2.3;
      c=color*(.842+.196*facing+.11*shift);
      world=(modelMatrix*vec4(p,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
  fragmentShader:`varying vec3 c;varying vec3 world;
    ${shadows}
    uniform sampler2D tuftMask;
    ${lakeWind}
    void main(){
      float g=sin(world.x*1.6+world.z*1.3+sin(world.z*2.3))+sin(world.z*1.9-world.x*.7);
      vec3 grass=mix(c*vec3(.52,.78,1.08),c*vec3(1.07,1.08,.90),smoothstep(-.92,.80,g));
      vec3 fleck=texture2D(tuftMask,world.xz*.173).rgb-.5;
      float swathe=windAt(world.xz,world.y,breeze)+.127*sin(2.*breeze-.88*world.x-.51*world.z);
      grass*=.99+.20*fleck.r+.26*fleck.g+.18*fleck.b;
      grass+=smoothstep(.57,.94,swathe)*vec3(.031,.039,.011)*smoothstep(.07,.51,c.g);
      float sun=sunlight(world);
      vec3 painted=grass*mix(vec3(.178,.417,.672),vec3(1.053,1.039,.949),sun);
      if(world.y<-.01){
        vec2 net=refractedLight(world);
        painted=painted*(.84+.21*net.y)+sun*net.x*vec3(.051,.136,.091);
      }
      painted=bounce(painted,world,sun);
      gl_FragColor=vec4(daylight(painted,world),1.);
      #include <colorspace_fragment>
    }`})
  put(root,geo(v,c,ii,wind),mat).name='苔草 · 绒毯'
}
