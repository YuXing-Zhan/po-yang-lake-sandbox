import * as T from 'three'
import { banks } from './banks.js'
import { shadows,illumination } from './lights.js'
export const {PI,sin,cos,exp,sqrt,pow,abs,min,max}=Math
export const tau=2*PI, clamp=t=>min(1,max(0,t)), smooth=t=>clamp(t)**2*(3-2*clamp(t))
let seed=8627
export function seedShapes(n){seed=n}
export function rand(){seed=seed*16807%2147483647;return seed/2147483647}
export const vec=(...v)=>new T.Vector3(...v)
// The initial 10 × 7.3 unit shore stays in place within a 20 × 14.6 unit floodplain.
export const WIDTH=10, DEPTH=7.30, CENTER=-3.65, FRONT=CENTER+DEPTH, BACK=CENTER-DEPTH, BOTTOM=-3.05, Z_SCALE=WIDTH/DEPTH
export const uniforms={...illumination,duck0:{value:new T.Vector2()},duck1:{value:new T.Vector2()},clockSec:{value:0},tide:{value:0},rise:{value:0},wake:{value:new T.Vector3(0,0,-20)},bill:{value:new T.Vector3(0,0,-20)}}

// A low wetland basin, two meanders, a shallow sill and a deeper foreground channel.
// All heights are illustrative model units, not a measured elevation grid.
export function ground(x,z){
  const bank=marshHeight(x,z)
  if(z<-3.22)return bank
  // A single channel, continuous across all twenty units of the illustrative cut.
  const shoal=-2.21+.137*sin(x*1.35+z*.51)+.065*cos(2.51*x-z*3.2)+.025*sin(7.2*x+8.6*z)
  const d=smooth((z-1.72-.172*sin(x*1.25)-.07*cos(x*3.8))/.966)
  const front=bank+(shoal-bank)*d
  // The southeast window occupies about half of the lower right quadrant.
  const inlet=bayMask(x,z)
  const depth=-2.06+.16*sin(x*1.54+z*.74)+.105*sin(3.7*z+x)+.043*cos(z*8-x*3)
  return front+(depth-front)*inlet*(1.-d)
}
export function bayMask(x,z){
  const left=3.79+.28*sin(z*1.34-.63)
  const back=-2.31+.146*sin(x*1.55)+.09*sin(x*3.06)
  return smooth((x-left+.66)/1.32)*smooth((z-back+.61)/1.22)
}
function marshHeight(x,z){
  const a=x+.14*sin(z*3+x)+.06*cos(x*4+z*3), b=z+.09*sin(x*3-z)
  const f=b-1.21+.33*a+.44*sin(1.37*a-.39)+.17*cos(2.2*a)
  const edge=smooth((f+.45)/2.14)
  const pond=((a+3.04)/1.16)**2+((b+.55)/1.26)**2
  const creek=a+.7-.60*sin(b*1.62-.3)-.16*b
  const braid=a-1.9+.74*cos(b*1.96-.6)
  const grain=.018*sin(x*7.7+z*2.6)*cos(z*5.8)+.009*sin(x*13-z*5)
  const bank=.24+.064*sin(1.57*a+1.72*b)+.077*cos(3*b-a*1.54) +grain
   -1.61*edge - .75*exp(-pond*pond*1.45)
   -.62*exp(-(creek*creek)/.23)*(1-edge)-.54*exp(-(braid*braid)/.21)*(1-edge)
   +.43*exp(-((x+3.7)**2/2.55+(z+2.86)**2/1.02))
  const bend=b-.38+.38*(a-2.2)-.15*sin(a*2.1)
  const shelf=-.12-.09*bend-.16*bend*bend-.25*(a-2.36)**2*.19+.03*cos(a*4.1-b)
  const bar=.205-.078*(a-3.55)**2-1.84*(b+.09+.21*(a-3.15)+.14*(a-3.46)**2)**2
  const grassTip=.21-.35*(a+4.98)**2-.74*(b-3.11)**2
  const core=max(bank,shelf,bar+grain,grassTip+grain)
  const blend=max(smooth((abs(x)-4.72)/1.31),smooth((-z-3.24)/1.59))
  if(!blend)return core
  // Long, low sand bars shaped by the outside of the bend, leaving two open pools.
  const X=a+.15*sin(z*1.88+x*.71),Z=b+.184*sin(x*1.52-z*.86)
  let deep=-1.37+.061*cos(X*2.7+Z*1.63)+.054*cos(Z*3.3-X*.74)
  const shelfBar=(u,v,width,depth,tilt,high,arc=0)=>{
    const dx=X-u,dz=Z-v
    const lx=dx+dz*tilt
    if(abs(lx)>width+1.71)return
    const lz=dz-dx*tilt+arc*lx*lx
    const edge=(1-sqrt((lx/width)**2+(lz/depth)**2))*min(width,depth)
    const zone=.82+.18*sin(X*2.19+Z*3.7)+.12*cos(X*3.26-Z*1.58)
    const top=high*zone+grain+.045*sin(X*2.7+Z*1.31)
    const slope=smooth((edge+1.09)/1.33)
    const level=-1.37+(top+1.37)*slope
    deep=max(deep,level)
  }
  // The west shore wraps around a small backwater.
  shelfBar(-5.56,-2.71,2.22,1.32,.37,.48,-.087)
  shelfBar(-8.59,-.94,2.52,1.18,-.38,.26,-.084)
  shelfBar(-9.01,1.58,1.51,1.48,-.21,.34,.29)
  shelfBar(-7.9,2.74,1.49,.54,.16,.17,.16)
  shelfBar(-5.40,1.95,1.03,1.47,-.29,.23,.0)
  shelfBar(-8.48,-5.19,2.74,1.43,.49,.36,.15)
  shelfBar(-6.04,-6.62,1.55,.78,-.18,.165,.19)
  // A broad curved sedge bed, with a quiet inner lagoon.
  shelfBar(-3.18,-4.17,2.74,.95,-.09,.28,.21)
  shelfBar(-.60,-5.93,1.68,.68,-.06,.188,-.36)
  shelfBar(2.88,-6.55,2.65,1.19,-.17,.31,-.175)
  shelfBar(4.6,-3.88,1.58,1.72,.27,.36,.13)
  shelfBar(5.11,-1.66,1.11,1.46,-.17,.23,.05)
  // The east inlet and the shallow shingle bar at its mouth.
  shelfBar(8.8,-2.42,1.36,2.28,.36,.31,.15)
  shelfBar(8.92,-6.64,1.88,1.63,-.45,.42,.18)
  shelfBar(8.71,-8.33,1.6,1.75,.29,.38,.15)
  shelfBar(7.57,.94,2.39,.79,-.23,.205,.17)
  shelfBar(6.24,-4.79,1.39,.55,-.33,.16,-.055)
  // A distant flood bank, split by two channels.
  shelfBar(-9.41,-9.9,1.79,2.12,-.44,.42,-.1)
  shelfBar(-6.11,-9.62,2.95,1.75,.28,.34,-.09)
  shelfBar(-2.6,-9.49,2.96,1.21,.27,.28,.07)
  shelfBar(.21,-10.58,2.34,1.55,-.32,.41,-.055)
  shelfBar(4.28,-9.81,2.62,.99,.16,.257,-.077)
  shelfBar(6.46,-10.87,1.20,1.64,-.33,.35,.13)
  shelfBar(-6.97,3.15,2.71,1.07,.006,.37,.13)
  shelfBar(8.3,3.38,2.46,1.23,-.02,.41,-.04)
  return core+(deep-core)*blend
}
export function geo(positions,colors,indices,wind){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  if(indices) g.setIndex(indices)
  if(wind)g.setAttribute('bend',new T.Float32BufferAttribute(wind,1))
  g.computeVertexNormals()
  return g
}
export function put(root,geometry,material,x=0,y=0,z=0){
  const o=new T.Mesh(geometry,material)
  o.position.set(x,y,z);root.add(o)
  return o
}
export function grid(nx,nz){
  const v=[],i=[]
  for(let j=0;j<=nz;j++)for(let k=0;k<=nx;k++){
    const x=WIDTH*(k*2/nx-1),z=CENTER+DEPTH*(j*2/nz-1),a=j*(nx+1)+k
    v.push(x,ground(x,z),z)
    if(j<nz&&k<nx)i.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2)
  }
  return geo(v,null,i)
}
export function terrain(scene){
  const g=grid(346,254)
  put(scene,g,new T.ShaderMaterial({uniforms,
    vertexShader:`
    varying vec3 vP;varying float light;varying vec3 wp;
    void main(){
      vP=position;light=dot(normal,normalize(vec3(-.65,1.,-.27)));wp=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`
    uniform float tide,rise,clockSec;
    varying vec3 vP; varying float light; varying vec3 wp;
    ${shadows}
    void main(){
      float y=vP.y;
      float d=tide-y;
      float patchy=.45+.27*sin(vP.x*1.62+vP.z*1.41+sin(vP.z*3.))*cos(vP.z*1.57-vP.x*1.33)
        +.18*sin(6.*vP.x+vP.z)*cos(6.88*vP.z-vP.x*4.)+.10*sin(12.*vP.x+7.*vP.z);
      patchy=smoothstep(.19,.76,patchy);
      vec3 sand=mix(vec3(.46,.26,.095),vec3(.97,.675,.25),smoothstep(-.045,.083,y));
      vec3 veg=mix(vec3(.044,.288,.114),vec3(.274,.532,.055),patchy);
      vec3 color=mix(sand,veg,smoothstep(.077,.174,y));
      color=mix(color,vec3(.27,.54,.06),rise*smoothstep(.21,.65,y));
      color*=.58+.49*light;
      color=mix(color,color*vec3(.78,1.01,1.09)+vec3(.012,.013,.025),smoothstep(2.,10.6,-vP.z)*smoothstep(.04,.34,y));
      vec2 p=vP.xz*9.+vP.y*vec2(2.,3.);
      float t=clockSec*.62831853;
      float net=abs(sin(p.x+sin(p.y*.91+t)+t)+cos(p.y+sin(p.x*.72+t)));
      color=mix(color,mix(vec3(.25,.67,.35),vec3(.008,.19,.185),smoothstep(.1,1.51,d)),smoothstep(-.01,.22,d)*.87);
      color+=vec3(.076,.11,.044)*(1.-smoothstep(.01,.17,net))*smoothstep(.0,.1,d);
      color*=1.-.22*smoothstep(.14,.43,d);
      color*=.98+.02*sin(66.*p.x)*sin(59.*p.y);
      color*=mix(vec3(.48,.68,.84),vec3(1.),sunlight(wp));
      gl_FragColor=vec4(daylight(color,wp),1.);
      #include <colorspace_fragment>
    }`
  }))
  // A shallow section with the same perimeter as the open water.
  const rim=[]
  const N=240
  for(let j=0;j<4;j++)for(let i=0;i<N;i++){
    const a=i/N,x=WIDTH*[2*a-1,1,1-2*a,-1][j],z=CENTER+DEPTH*[-1,2*a-1,1,1-2*a][j]
    rim.push([x,ground(x,z),z])
  }
  banks(scene,rim)
  put(scene,new T.BoxGeometry(2*WIDTH,.024,2*DEPTH),new T.MeshBasicMaterial({color:0x6b4d42}),0,BOTTOM,CENTER)
  water(scene,g,rim)
}

function water(scene,g,rim){
  const common=`
    uniform float clockSec,tide;
    uniform vec3 wake, bill;
    uniform vec2 duck0,duck1;
    uniform sampler2D mirrorMap;
    varying vec4 clipPos;
    varying vec3 vWorld;
    ${shadows}
    varying vec3 p;
    varying float h;
    float wave(vec2 p) {
      float t=clockSec*.62831853;
      return .009*sin(5.*p.x+6.*p.y+2.*t)+.006*sin(10.*p.y-4.*p.x+3.*t)+.004*cos(14.*p.y+p.x*7.-t*4.);
    }
  `
  const surface=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:common+`
      void main(){p=position;h=position.y;p.y=tide+wave(p.xz);
        vWorld=(modelMatrix*vec4(p,1.)).xyz;
        clipPos=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_Position=clipPos;}
    `,
    fragmentShader:common+`
    void main(){
      float time=clockSec*.62831853;
      float depth=p.y-h;
      if(depth<-.008)discard;
      vec2 q=p.xz;
      float gust=sin(q.x*3.+q.y*2.-time*2.)*.5+.5;
      float l=sin(q.x*6.+q.y*23.+time*2.+sin(q.x*3.-time)*1.82+2.5*gust)
              +sin(q.x*3.-q.y*17.+time*3.+1.05*sin(q.y*5.+time+q.x));
      float sparkle=smoothstep(1.86,1.96,l)*smoothstep(.08,.94,abs(sin(q.x*1.32-4.*q.y)));
      float w=sin(q.x*2.+q.y*4.+time)+cos(q.x*2.4-q.y*2.2+time);
      float shore=1.-smoothstep(.0,.035,abs(depth-.012));
      vec3 color=mix(vec3(.103,.84,.59),vec3(.004,.444,.602),smoothstep(.015,1.1,depth));
      color+=vec3(.013,.036,.06)*(w*.69+l*.39);
      float r=length(vWorld.xz-wake.xy);
      float t=clockSec-wake.z;
      float touch=(1.-smoothstep(.0,.028,abs(sin((r-1.4*t)*13.)*.15)))*(1.-smoothstep(.0,.67,abs(r-1.4*t)))*(1.-smoothstep(.1,2.6,t));
      float d=length(vWorld.xz-bill.xy);
      float front=d-.43*bill.z;
      float ring=(1.-smoothstep(.001,.025,abs(front)))+.68*(1.-smoothstep(.001,.021,abs(front+.155)));
      ring*=smoothstep(.0,.24,bill.z)*(1.-smoothstep(.62,2.6,bill.z));
      vec2 uv=clipPos.xy/clipPos.w*vec2(-.5,.5)+.5;
      float ripple=l*.7+sin(73.*q.y+14.*q.x-4.*time)*.45+sin(104.*q.y+time*4.)*.28;
      uv+=vec2(ripple*.0024,(l+w+ripple)*.00132)+ring*.006;
      vec4 ref=texture2D(mirrorMap,uv);
      float mask=ref.a*smoothstep(.0,.11,depth);
      float dl=sunlight(vWorld);
      color*=mix(vec3(.31,.65,.81),vec3(1.),dl);
      float edge=1.-smoothstep(0.,.018,min(10.-abs(p.x),7.30-abs(p.z+3.65)));
      float du=min(length((vWorld.xz-duck0)*vec2(.88,1.18)),length((vWorld.xz-duck1)*vec2(.88,1.18)));
      float smallRipple=1.-smoothstep(.003,.027,abs(du-.393-.023*sin(time*4.+p.x*7.)));
      float foam=clamp(sparkle*.63+shore*.65+edge*.80+touch+ring*.88+.53*smallRipple,0.,1.);
      color=mix(color,ref.rgb*vec3(.78,.94,.91)+vec3(.0,.049,.074),mask*.80);
      color=mix(color,vec3(.87,1.,.968),foam);
      gl_FragColor=vec4(daylight(color,vWorld),clamp(.32+smoothstep(.0,.68,depth)*.43+foam*.70+mask*.36,0.,1.));
      #include <colorspace_fragment>
    }`})
  const top=put(scene,g,surface)
  top.renderOrder=4
  const v=[],idx=[]
  rim.forEach(([x,y,z],i)=>{
    v.push(x,y-.002,z,x,2,z)
    const a=i*2,b=(a+2)%(2*rim.length)
    idx.push(a,a+1,b,b,a+1,b+1)
  })
  const side=put(scene,geo(v,null,idx),new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:common+`
      void main(){p=position;h=tide+wave(p.xz);p.y=min(p.y,h);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}
    `,
    fragmentShader:common+`
      void main(){
        float d=h-p.y;
        vec3 col=mix(vec3(.019,.83,.84),vec3(.007,.225,.313),smoothstep(.0,2.22,d));
        float a=sin((p.x+p.z)*8.+clockSec*.62831853+p.y*4.)+sin((p.x+p.z)*11.+p.y*3.7-clockSec*1.256637);
        col+=.1*vec3(.28,1.,.93)*a*(1.-smoothstep(.02,1.35,d));
        col+=.38*(1.-smoothstep(.0,.028,d));
        float beam=sin((p.x+p.z)*3.36+2.2*p.y+sin(2.1*p.z+clockSec*.62831853))+.31*sin((p.x+p.z)*6.64+p.y*3.05-clockSec*.62831853);
        col+=vec3(.16,.28,.18)*smoothstep(.76,1.22,beam)*(1.-smoothstep(.11,2.32,d));
        gl_FragColor=vec4(col,.245);
        #include <colorspace_fragment>
      }
    `}))
  side.renderOrder=3
}
