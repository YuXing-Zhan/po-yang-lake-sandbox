import * as T from 'three'
import {carpet} from './carpet.js'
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
export const uniforms={...illumination,drip:{value:new T.Vector3(0,0,-8)},tuftMask:{value:carpet()}, duckHeading:{value:[new T.Vector4(),new T.Vector4()]},splashes:{value:Array.from({length:4},()=>new T.Vector4(0,0,10,0))},duck0:{value:new T.Vector2()},duck1:{value:new T.Vector2()},feet:{value:Array.from({length:4},()=>new T.Vector4(0,0,0,0))},clockSec:{value:0},tide:{value:0},rise:{value:0},wake:{value:new T.Vector3(0,0,-20)},bill:{value:new T.Vector3(0,0,-20)}}

// The low swale connects the sheltered backwater to the feeding shelf.
// Each station describes lateral position, half-width and water depth.
// Interpolate along z with a smooth slope to keep the bends continuous.
const stations=[
  [-1.54,.75,.64],[-1.06,1.08,.61],[.11,.83,.575],[.04,.83,.53],
  [-.77,.93,.44],[-.62,.85,.412],[.57,1.11,.368],[1.54,1.27,.315],
  [1.94,1.17,.206],[1.85,.92,.213],[1.74,.89,.19]
]
function channelAt(z,j){
  const q=clamp((z+7.25)/9.6)*10
  const i=min(9,Math.floor(q)),u=q-i
  const A=stations[max(i-1,0)][j],B=stations[i][j],C=stations[i+1][j],D=stations[min(10,i+2)][j]
  const m0=(C-A)*.5,m1=(D-B)*.5
  return B+u*(m0+u*(3*(C-B)-2*m0-m1+u*(2*(B-C)+m0+m1)))
}
export function riverCentre(z){
  return channelAt(z,0)+.057*sin(4.01*z)
}
function positiveBank(x,z,h){
  // Broad high backshore, lower secondary levee and a grazed narrow toe.
  // Keep relief at the settlement and at animal crossing points unchanged.
  if(h<-.1||z>-.75)return h
  const hill=(cx,cz,sx,sz,slant=0)=>exp(-(((x-cx+slant*(z-cz))/sx)**2+((z-cz)/sz)**2))
  const levee=.76*hill(-7.25,-9.61,3.21,1.67,.55)+.364*hill(-3.81,-9.51,1.59,.97,-.43)
    +.33*hill(-8.96,-5.29,1.96,1.18,-.61)+.58*hill(8.91,-7.41,1.94,1.78,.42)
    +.296*hill(5.43,-10.19,1.82,1.14,-.81)+.17*hill(3.74,-5.86,1.65,1.1,.41)
    +.147*hill(-4.27,-2.86,2.62,1.31,-.23)
  const rise=levee*(1+.087*sin(x*2.76-z*1.27)+.076*cos(3.24*z+.87*x))
  return h+rise*smooth((h+.175)/.54)*smooth((-z-.75)/.94)
}
function relief(x,z,h){
  let bank=positiveBank(x,z,h)
  if(z>1.74||z< -7.1||x< -3.36||x>4.41)return bank
  // A gently eroded nose across from the feeding shelf. The secondary
  // channel turns into a sheltered pocket instead of a needle-like island.
  const bar=.26-.115*(x-2.83+.52*(z+2.05))**2-.21*(z+2.56)**2
    +.038*cos(x*2.04-z*2.72)+.033*sin(3.05*z+x*.85)
  const lap=max(0,.18-abs(bar-bank))
  const bridge=max(bank,bar)+lap*lap/.72
  bank+=(bridge-bank)*smooth((x-.32)/.91)*smooth((4.41-x)/.85)*smooth((-z-.44)/.93)
  const scoured=.159-.44*(z+1.31)-.074*cos(x*2.5-z)
  const toe=smooth((x-2.26)/.89)*smooth((4.41-x)/.69)*smooth((1.07-z)/.73)
  bank+=(min(bank,max(-.154,scoured))-bank)*toe
  const dx=x-riverCentre(z)
  const width=channelAt(z,1)+.041*sin(2.4*x+z*5.14)+.046*sin(2.88*z-.87*x)
  const edge=abs(dx)/width
  const depth=channelAt(z,2)
  const grade=-depth+(depth+.014)*edge**1.71+.013*sin(5.11*x-3.2*z)
  // Rounded shoulders soften the join between the cut and the old meadow.
  const join=max(0,.174-abs(bank-grade))
  const cut=min(bank,grade)-join*join/.696
  const influence=smooth((z+7.1)/.85)*smooth((1.74-z)/1.27)
  return bank+(cut-bank)*influence
}

// A low wetland basin, two meanders, a shallow sill and a deeper foreground channel.
// All heights are illustrative model units, not a measured elevation grid.
export function ground(x,z){
  const bank=relief(x,z,marshHeight(x,z))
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
  const bar=-.114-.031*(a-3.55)**2-.32*(b+.07+.28*(a-3.15))**2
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
    const overlap=max(0,.146-abs(deep-level))
    deep=max(deep,level)+overlap*overlap/.584*smooth((level+1.29)/.56)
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
  const mesh=geo(v,null,i)
  mesh.userData.divisions={nx,nz}
  return mesh
}
// Triangle interpolation shared by roots, toes and pebbles on steep banks.
let heights=null
export function surfaceAt(x,z){
  if(!heights)return ground(x,z)
  const {nx,nz}=heights.userData.divisions
  const a=clamp((x+WIDTH)/(2*WIDTH))*nx,b=clamp((z-BACK)/(2*DEPTH))*nz
  const i=min(nx-1,Math.floor(a)),j=min(nz-1,Math.floor(b)),u=a-i,v=b-j
  const pos=heights.attributes.position.array
  const p=3*(j*(nx+1)+i)+1,q=p+3*(nx+1)
  if(u+v<=1)return pos[p]*(1-u-v)+pos[p+3]*u+pos[q]*v
  return pos[q+3]*(u+v-1)+pos[p+3]*(1-v)+pos[q]*(1-u)
}
export function terrain(scene){
  const g=grid(346,254)
  heights=g
  const groundSurface=put(scene,g,new T.ShaderMaterial({uniforms,
    vertexShader:`
    varying vec3 vP;varying float light;varying vec3 wp;
    uniform vec3 solar;
    void main(){
      vP=position;light=dot(normalize((normalMatrix*normal)*mat3(viewMatrix)),solar);wp=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`
    uniform float tide,rise,clockSec;
    uniform sampler2D tuftMask;
    varying vec3 vP; varying float light; varying vec3 wp;
    ${shadows}
    void main(){
      float y=vP.y;
      float d=tide-y;
      float patchy=.45+.27*sin(vP.x*1.62+vP.z*1.41+sin(vP.z*3.))*cos(vP.z*1.57-vP.x*1.33)
        +.18*sin(6.*vP.x+vP.z)*cos(6.88*vP.z-vP.x*4.)+.10*sin(12.*vP.x+7.*vP.z);
      patchy=smoothstep(.19,.76,patchy);
      float shoreGrain=sin(24.*vP.x+5.*vP.z)*cos(22.*vP.z-3.*vP.x);
      vec2 flow=wp.xz*.22+vec2(sin(wp.z*.71),cos(wp.x*.64))*.073;
      vec3 variation=texture2D(tuftMask,flow).rgb-.5;
      float marks=texture2D(tuftMask,flow*vec2(-.617,.85)+.237).b-.5;
      float rootMass=dot(variation,vec3(.32,.55,.4))+.32*marks;
      float wet=y+.005*shoreGrain+.009*sin(vP.z*18.-vP.x*11.)+.019*rootMass;
      float flats=smoothstep(.09,.76,patchy+.38*variation.g-.09*sin(vP.z*6.88+vP.x*2.));
      float steep=1.-abs(normalize(cross(dFdx(wp),dFdy(wp))).y);
      vec3 silt=mix(vec3(.104,.114,.055),vec3(.361,.229,.084),flats);
      vec3 sand=mix(silt,vec3(.786,.531,.233),smoothstep(-.035,.122,wet)*(.96-.41*steep));
      sand*=vec3(.94,.96,.93)+.071*patchy+.042*shoreGrain;
      float rim=1.-smoothstep(.0,.027,abs(wet-.019));
      sand+=vec3(.057,.072,.042)*rim*smoothstep(.16,.69,flats);
      float band=.061+.077*flats+.036*variation.r+.055*variation.g+.048*variation.b+.044*marks-.031*steep;
      float green=smoothstep(band-.043,band+.028,wet);
      float topcoat=smoothstep(.25,.68,patchy+.38*variation.r+.16*variation.g);
      vec3 veg=mix(vec3(.056,.31,.118),vec3(.288,.557,.066),topcoat);
      veg*=.89+.34*rootMass+.16*marks;
      veg+=smoothstep(.18,.46,variation.b+.41*variation.g)*vec3(.124,.11,.019);
      sand*=1.+.19*rootMass+.078*marks;
      vec3 color=mix(sand,veg,green);
      color=mix(color,vec3(.27,.54,.06),rise*smoothstep(.21,.65,y));
      color*=.64+.43*smoothstep(-.13,.82,light);
      color=mix(color,color*vec3(.78,1.01,1.09)+vec3(.012,.013,.025),smoothstep(2.,10.6,-vP.z)*smoothstep(.04,.34,y));
      if(d>-.01){
        vec2 net=refractedLight(wp);
        vec3 bed=mix(vec3(.153,.49,.24),vec3(.007,.135,.146),smoothstep(.17,1.91,d));
        color=mix(color,bed,smoothstep(-.01,.20,d)*.925);
        color*=.84+.18*net.y;
        color+=vec3(.091,.198,.12)*net.x*smoothstep(.01,.21,d);
      }
      float direct=diffuseShadow(wp);
      color*=mix(vec3(.409,.635,.796),vec3(1.),direct);
      color=bounce(color,wp,direct);
      gl_FragColor=vec4(daylight(color,wp),1.);
      #include <colorspace_fragment>
    }`
  }))
  groundSurface.name='湖洲 · 地表'
  // A shallow section with the same perimeter as the open water.
  const rim=[]
  const {nx,nz}=g.userData.divisions
  for(let j=0;j<4;j++){
    const N=j%2?nz:nx
    for(let i=0;i<N;i++){
      const a=i/N,x=WIDTH*[2*a-1,1,1-2*a,-1][j],z=CENTER+DEPTH*[-1,2*a-1,1,1-2*a][j]
      rim.push([x,ground(x,z),z,j])
    }
  }
  banks(scene,rim)
  put(scene,new T.BoxGeometry(2*WIDTH,.024,2*DEPTH),new T.MeshBasicMaterial({color:0x3c4243}),0,BOTTOM,CENTER)
  water(scene,g,rim)
}

export const waveGLSL=`
    float wave(vec2 p) {
      float t=clockSec*.62831853;
      float shelter=.58+.18*sin(p.x+.54*p.y+.16*sin(t))+.14*cos(1.61*p.y-.28*p.x);
      return shelter*(.008*sin(3.9*p.x+5.8*p.y-2.*t)+.005*sin(9.3*p.y-2.4*p.x+2.*t)+.002*cos(13.*p.y+p.x*7.-t*3.));
    }
`
function water(scene,g,rim){
  const common=`
    uniform float clockSec,tide;
    uniform vec3 wake, bill, drip;
    uniform vec2 duck0,duck1;
    uniform vec4 duckHeading[2];
    uniform vec4 feet[4];
    uniform vec4 splashes[4];
    uniform vec2 mirrorSize;
    uniform sampler2D mirrorMap;
    varying vec4 clipPos;
    varying vec3 vWorld;
    ${shadows}
    varying vec3 p;
    varying float h;
    ${waveGLSL}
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
      vec2 world=vWorld.xz;
      float gust=.5+.5*sin(dot(world,vec2(2.6,1.9))-time*2.);
      float l=sin(q.x*6.+q.y*23.+time*2.+sin(q.x*3.-time)*1.82+2.5*gust)
            +sin(q.x*3.-q.y*17.+time*3.+1.05*sin(q.y*5.+time+q.x));
      float w=sin(q.x*2.+q.y*4.+time)+cos(q.x*2.4-q.y*2.2+time);
      float paint=.5+.5*cos(4.6*q.y+sin(q.x*1.68-2.*time)+w);
      float openWater=smoothstep(.03,.36,depth);
      float rimEdge=min(10.-abs(p.x),7.30-abs(p.z+3.65));
      float edge=(1.-smoothstep(0.,.014,rimEdge))*smoothstep(.13,.94,paint);
      float shore=(1.-smoothstep(.0,.038,abs(depth-.008)))*(.11+.59*paint)*smoothstep(-.66,.13,w);
      vec3 viewDir=normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]));
      float fresnel=pow(1.-clamp(abs(viewDir.y),0.,1.),2.);
      float lee=.53+.23*cos(world.y*1.31-.46*world.x-.17*sin(time))+.22*sin(.78*world.x+.61*world.y);
      float running=mix(.16,1.,lee*openWater);

      // Near-shore green, a cooler pool in open water and reflected light from
      // suspended silt. The darkest band underneath the birds sets off the white.
      vec3 color=mix(vec3(.129,.651,.408),vec3(.006,.356,.485),smoothstep(.02,1.27,depth));
      color=mix(color,vec3(.017,.376,.329),.43*smoothstep(.14,.44,depth)*(1.-smoothstep(.54,1.24,depth)));
      color+=vec3(.014,.046,.043)*(w*.34+l*.092+.26*paint);
      color=mix(color,vec3(.25,.69,.72),.24*fresnel);
      color+=irradianceAt(vWorld+vec3(0.,.12,0.)).rgb*vec3(.036,.104,.076);
      float dl=diffuseShadow(vWorld);
      float nearShelter=coverAt(vWorld).g;
      color*=mix(vec3(.323,.609,.758),vec3(1.),dl)*mix(1.,.74,nearShelter);

      // A footfall sends out a small independent ripple and leaves a soft mark
      // while the bird is standing. The bill rings are larger and slower.
      float footsteps=0.,contact=0.;
      for(int i=0;i<4;i++){
        vec4 foot=feet[i];
        float dist=length(world-foot.xy);
        float age=foot.z;
        float fresnel=(1.-smoothstep(.011,.052,abs(dist-.061)))*(1.-smoothstep(.046,.12,foot.w));
        float tracery=1.-smoothstep(.001,.017,abs(dist-.053-.32*age));
        footsteps+=.31*tracery*(1.-smoothstep(.07,1.02,age))*smoothstep(.0,.06,age)+.143*fresnel;
        contact+=.38*exp(-149.*dist*dist);
      }
      float splash=0.;
      vec2 gradient=vec2(0.);
      for(int i=0;i<4;i++){
        vec4 event=splashes[i];
        if(event.z<1.94){
          vec2 delta=world-event.xy;
          float dist=length(delta);
          float t=event.z;
          float front=dist-(.072+.70*t-.096*t*t);
          float tail=front+.153;
          float fade=event.w*(1.-smoothstep(.05,1.92,t));
          float width=.011+.012*t;
          float ring=1.-smoothstep(.001,width,abs(front));
          float inner=1.-smoothstep(.001,width,abs(tail));
          splash+=fade*(.94*ring+.46*inner)*(.81+.19*cos(23.*delta.x+9.*delta.y));
          splash+=.62*fade*(1.-smoothstep(.004,.019,abs(tail+.11)))*smoothstep(.2,.55,t);
          gradient+=delta/max(dist,.01)*fade*(sin(front*27.)*exp(-32.*front*front)
            +.62*sin(tail*32.)*exp(-62.*tail*tail));
        }
      }
      float r=length(world-wake.xy),t=clockSec-wake.z;
      float touch=(1.-smoothstep(.001,.037,abs(sin((r-1.04*t)*12.)*.14)))
        *(1.-smoothstep(.09,.69,abs(r-1.04*t)))*(1.-smoothstep(.1,2.65,t));
      float d=length(world-bill.xy),front=d-.43*bill.z;
      float ring=(1.-smoothstep(.001,.026,abs(front)))+.65*(1.-smoothstep(.001,.021,abs(front+.155)));
      ring*=smoothstep(.0,.21,bill.z)*(1.-smoothstep(.46,2.55,bill.z));
      float dropDistance=length(world-drip.xy)-.316*drip.z;
      ring+=(1.-smoothstep(.001,.014,abs(dropDistance)))*smoothstep(.0,.07,drip.z)
        *(1.-smoothstep(.04,.89,drip.z))*.73;
      float smallRipple=0.;
      for(int j=0;j<2;j++){
        vec2 d=world-(j==0?duck0:duck1);
        vec4 h=duckHeading[j];
        vec2 bird=vec2(dot(d,h.xy),dot(d,vec2(-h.y,h.x)));
        float du=length(bird*vec2(.91,1.47));
        float tail=max(0.,-bird.x);
        float arc=abs(bird.y)-.162-.42*tail;
        float trail=(1.-smoothstep(.003,.028,abs(arc+.048*sin(12.*tail-3.*time))))
          *smoothstep(.02,.26,tail)*(1.-smoothstep(.28,.93,tail))*h.z;
        float lap=1.-smoothstep(.004,.028,abs(du-.343-.018*sin(time*4.+p.x*7.)));
        float tap=length(bird-vec2(.457,.0));
        smallRipple+=lap*(.32+.47*paint)+trail*.778+
           h.w*(1.-smoothstep(.002,.019,abs(tap-.17*h.w)));
        contact+=.47*exp(-du*du*7.3);
      }
      color*=1.-min(.58,contact);

      // Keep the reflected shapes readable in the quiet pool. A pair of short
      // waves breaks up their outlines rather than wobbling the whole image.
      vec2 uv=clipPos.xy/clipPos.w*vec2(-.5,.5)+.5;
      float ripple=l*.57+sin(33.*q.y+6.2*q.x-time*3.+.61*sin(q.x*4.6))*.42;
      float distortion=(.41+.37*paint+.18*gust)*running;
      float kick=ring+footsteps+touch+.61*smallRipple;
      uv+=vec2(ripple*.0024,(l+w+ripple)*.0017)*distortion+vec2(.0021,.0016)*kick;
      uv+=gradient*.0051;
      float maskBounds=smoothstep(.0,.015,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
      vec4 ref=texture2D(mirrorMap,clamp(uv,.5/mirrorSize,1.-.5/mirrorSize));
      float mask=ref.a*smoothstep(.0,.095,depth)*maskBounds;
      vec3 echo=ref.rgb*vec3(.73,.84,.855)+vec3(.004,.048,.056);
      float calm=clamp( .53+.34*fresnel+.10*(1.-running)-.073*paint,.24,.89);
      color=mix(color,echo,mask*calm);
      color=mix(color,vec3(.021,.294,.335),.09*openWater*(1.-fresnel));

      // Sparse brush strokes parallel to the wind; the light falls mainly down
      // one side of the channels. A few catch the sun in a second, warmer value.
      float lines=smoothstep(1.84,1.975,l)*smoothstep(.22,.97,abs(sin(q.x*1.20-4.*q.y)));
      float glimmer=lines*(.31+.48*paint)*openWater*(.36+.64*dl);
      float fleck=sin(q.y*55.+2.7*q.x+sin(q.x*4.4+time)+2.*time);
      float sheen=smoothstep(.922,.994,fleck)*smoothstep(.859,.99,sin(q.x*4.3+q.y*8.+sin(2.*time+q.y)));
      sheen*=smoothstep(.68,.95,paint)*openWater*.21*dl;
      // Sun road. The fan opens along the projected direction of reflection,
      // with broad broken highlights in the wind and small ones in the lee.
      vec2 across=normalize(1.e-4+vec2(viewDir.z,-viewDir.x));
      float off=dot(world-vec2(-2.7,-1.),across);
      float glitter=exp(-off*off*.072)*dl*openWater;
      float crest=dot(world,vec2(1.65,26.4))+1.37*sin(1.43*q.x-4.78*q.y+time)+.47*sin(q.y*9.1+q.x*3.56-2.*time)+time*2.;
      float strand=sin(crest)+.51*cos(17.*q.x-2.*q.y-time*2.+3.*cos(7.*q.y+time))+.47*cos(10.*q.x+1.67*q.y+time+3.*sin(4.*q.y+.83*q.x));
      float glint=smoothstep(1.56,1.958,strand)*(.29+.71*paint)*glitter;
      color+=vec3(.167,.116,.057)*glitter*(.17+.57*paint)*(.39+fresnel);
      float foam=clamp(glimmer*running*.66+sheen*.52+shore*.64+edge*.31+touch*.67+ring*.75+
        footsteps*.76+.45*smallRipple+splash+.66*glint,0.,1.);
      color=mix(color,mix(vec3(.79,.99,.951),vec3(1.,.958,.682),paint*dl*.81),foam);
      float opacity=.323+smoothstep(.0,.98,depth)*.36+.156*fresnel;
      gl_FragColor=vec4(daylight(color,vWorld),clamp(opacity+foam*.58+mask*.23+.29*contact,0.,1.));
      #include <colorspace_fragment>
    }`})
  // Keep precisely the same shoreline triangles on both surfaces, removing
  // only the land-locked faces. Their positions are shared with the terrain.
  const visible=[],index=g.index.array,points=g.attributes.position
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],c=index[i+2]
    if(Math.min(points.getY(a),points.getY(b),points.getY(c))<.037)visible.push(a,b,c)
  }
  const sheet=new T.BufferGeometry()
  sheet.setAttribute('position',points)
  sheet.setIndex(visible)
  const top=put(scene,sheet,surface)
  top.name='湖面 · 粼光'
  surface.forceSinglePass=true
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
        col+=.17*(1.-smoothstep(.0,.024,d));
        float beam=sin((p.x+p.z)*3.36+2.2*p.y+sin(2.1*p.z+clockSec*.62831853))+.31*sin((p.x+p.z)*6.64+p.y*3.05-clockSec*.62831853);
        col+=vec3(.101,.206,.136)*smoothstep(.76,1.22,beam)*(1.-smoothstep(.11,2.32,d));
        gl_FragColor=vec4(col,.245);
        #include <colorspace_fragment>
      }
    `}))
  side.renderOrder=3
  side.name='水下 · 浅岸'
  side.material.forceSinglePass=true
}
