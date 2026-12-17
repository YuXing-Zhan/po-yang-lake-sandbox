import * as T from 'three'
import {shade,shadows} from './lights.js'
import {sin,cos,exp,rand,abs,vec,tau,ground,geo,uniforms,put,smooth,clamp} from './land.js'
const col=s=>new T.Color(s)
export function vegetation(root,plot=null){
  const wide=!!plot
  const v=[],c=[],ii=[],wind=[]
  function vertex(x,y,z,color,b){
    v.push(x,y,z);c.push(color.r,color.g,color.b);wind.push(b)
    return v.length/3-1
  }
  function blade(x,y,z,h,w,dir,lean,base,tip,bend=1){
    const dx=sin(dir), dz=cos(dir)
    let a=vertex(x-dz*w,y,z+dx*w,base,0)
    vertex(x+dz*w,y,z-dx*w,base,0)
    const mid=base.clone().lerp(tip,.57)
    vertex(x+lean*dx*.32-dz*w*.74,y+h*.57,z+lean*dz*.32+dx*w*.74,mid,h*.15*bend)
    vertex(x+lean*dx*.32+dz*w*.74,y+h*.57,z+lean*dz*.32-dx*w*.74,mid,h*.15*bend)
    vertex(x+dx*lean,y+h,z+dz*lean,tip,h*bend)
    ii.push(a,a+1,a+2,a+1,a+3,a+2,a+2,a+3,a+4)
  }
  for(let i=0;i<(wide?3230:19800);i++){
    const x=wide?plot[0]+rand()*5:rand()*9.96-4.98,z=wide?plot[1]+rand()*3.65:rand()*7.26-3.63
    if(wide&&abs(x)<4.98&&z>-3.63)continue
    const h=ground(x,z)
    if(h<.062+rand()*.045)continue
    const patch=sin(x*2+cos(z*3.9))+cos(z*3-x)+.26*sin(x*6.2-z*9)
    const density=smooth((patch+1.2)/2.4)
    if(rand()>.42+.53*density)continue
    const ht=(.06+.21*density)*(.44+rand()*.83)*(.62+.38*smooth((h-.08)/.12))
    const bottom=col(0x207252).lerp(col(0x78982e),density*.6)
    const top=col(0x48b770).lerp(col(0xc5df4e),density*.86+rand()*.14).multiplyScalar(.82+rand()*.33)
    if(wide)top.lerp(col(0x5fca92),.27*smooth((-z-3.5)/6.5))
    const count=wide?4:5
    for(let k=0;k<count;k++){
      const a=tau*(k+rand())/count
      blade(x+sin(a)*.018,h-.032,z+cos(a)*.018,ht*(.68+rand()*.54)+.03,(.012+rand()*.013)*(wide?1.31:1.04),a,ht*rand()*.66,bottom,top)
    }
  }
  for(let i=0;i<(wide?106:550);i++){
    const x=wide?plot[0]+rand()*5:rand()*9.55-4.8,z=wide?plot[1]+rand()*3.65:rand()*6.97-3.55
    if(wide&&((x>-4.8&&x<4.75&&z>-3.55)||abs(x)>9.86||z>3.51||z<-10.82))continue
    const y=ground(x,z)
    if(y>-.52||sin(5*x+z)+cos(6*z)<-.3)continue
    for(let j=0;j<9;j++){
      const h=(.24+rand()*.64)*clamp(-y)
      blade(x,y-.015,z,h,.02+rand()*.019,rand()*tau,h*.54,col(0x054c4c),col(rand()<.3?0x8fce47:0x22b88b),1.4)
    }
  }
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms,vertexColors:true,
  vertexShader:`attribute float bend;
    uniform float clockSec;
    varying vec3 c;varying vec3 world;
    void main(){
      float t=clockSec*.62831853;
      vec3 p=position;
      float gust=.5+.5*sin(t-p.x*.8-.6*p.z);
      p.x+=bend*(.084+.18*gust*gust*sin(t*2.+p.z*2.1-p.x*2.2));
      p.z+=bend*.07*sin(3.*t+p.x*3.);
      c=color;world=(modelMatrix*vec4(p,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
  fragmentShader:`varying vec3 c;varying vec3 world;
    ${shadows}
    void main(){
      float g=sin(world.x*1.6+world.z*1.3+sin(world.z*2.3))+sin(world.z*1.9-world.x*.7);
      vec3 grass=mix(c*vec3(.49,.77,1.05),c*vec3(1.03,1.07,.90),smoothstep(-.92,.80,g));
      vec3 painted=grass*mix(vec3(.37,.61,.76),vec3(1.),sunlight(world));
      gl_FragColor=vec4(daylight(painted,world),1.);
      #include <colorspace_fragment>
    }`})
  put(root,geo(v,c,ii,wind),mat)
}
