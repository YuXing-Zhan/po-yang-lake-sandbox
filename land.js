import * as T from 'three'
import {swell,lakeBrush} from './waterlight.js'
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
export const uniforms={...illumination,dipMarks:{value:Array.from({length:5},()=>new T.Vector4(0,0,10,0))},impulses:{value:Array.from({length:3},()=>vec(0,0,-20))},drip:{value:new T.Vector3(0,0,-8)},tuftMask:{value:carpet()}, duckHeading:{value:[new T.Vector4(),new T.Vector4()]},splashes:{value:Array.from({length:4},()=>new T.Vector4(0,0,10,0))},duck0:{value:new T.Vector2()},duck1:{value:new T.Vector2()},feet:{value:Array.from({length:4},()=>new T.Vector4(0,0,0,0))},clockSec:{value:0},tide:{value:0},rise:{value:0},wake:{value:new T.Vector3(0,0,-20)},bill:{value:new T.Vector3(0,0,-20)}}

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
        color+=vec3(.106,.184,.103)*net.x*smoothstep(.047,.391,d);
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

export const waveGLSL=swell
function water(scene,g,rim){
  const common=`
    uniform float clockSec,tide;
    uniform vec3 wake;
    uniform vec2 duck0,duck1;
    uniform vec4 duckHeading[2];
    uniform vec2 mirrorSize,reflectUV;
    uniform vec3 sunDisc;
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
    ${lakeBrush}
    void main(){
      float time=clockSec*.62831853;
      float depth=p.y-h;
      if(depth<-.008)discard;
      vec2 world=vWorld.xz;
      vec3 viewDir=normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]));
      vec2 across=normalize(vec2(viewDir.z,-viewDir.x)+vec2(.00001));
      vec2 along=vec2(-across.y,across.x);
      float openWater=smoothstep(.015,.357,depth);
      float nearShelter=coverAt(vWorld).g;
      float exposure=(1.-.58*nearShelter)*(.21+.79*openWater);
      float direct=diffuseShadow(vWorld);
      vec4 swell=windWaves(world,time);
      float breezeStrength=swell.w*exposure;
      vec2 interaction=vec2(0.);
      float crest=.0,trough=.0,contact=.0;
      // The short, unequal wakes of a walking bird are distinct from an
      // expanding droplet, a landing fish and a fingertip pushing water.
      for(int i=0;i<3;i++){
        vec3 tap=impulses[i];
        ripple(interaction,crest,trough,world-tap.xy,clockSec-tap.z,.96,.063,1.,along,time);
      }
      for(int i=0;i<4;i++){
        vec4 event=splashes[i];
        ripple(interaction,crest,trough,world-event.xy,event.z,.689,.049,event.w,along,time);
        vec4 foot=feet[i];
        vec2 d=world-foot.xy;
        float len=length(d);
        float pierce=1.-smoothstep(.032,.128,foot.w);
        contact+=.38*exp(-154.*len*len);
        crest+=.059*pierce*(1.-smoothstep(.007,.026,abs(len-.059)));
        ripple(interaction,crest,trough,d,foot.z,.327,.038,.288,along,time);
      }
      ripple(interaction,crest,trough,world-bill.xy,bill.z,.444,.047,.82,along,time);
      ripple(interaction,crest,trough,world-drip.xy,drip.z,.332,.04,.39,along,time);
      for(int j=0;j<2;j++){
        vec2 d=world-(j==0?duck0:duck1);
        vec4 head=duckHeading[j];
        vec2 side=vec2(-head.y,head.x);
        vec2 v=vec2(dot(d,head.xy),dot(d,side));
        float du=length(v*vec2(.91,1.47));
        float tail=max(.0,-v.x);
        float tip=abs(v.y)-.17-.33*tail+.021*sin(9.*tail-time*3.);
        float envelope=smoothstep(.036,.283,tail)*(1.-smoothstep(.27,1.19,tail))*head.z;
        float wake=smoothstep(.0,.58,head.z)*exp(-tip*tip*99.)*envelope;
        float lap=exp(-447.*(du-.354)*(du-.354));
        interaction+=.058*side*sign(v.y)*wake*sin(33.*tip);
        interaction+=.023*d/max(.01,du)*lap;
        crest+=.17*lap+.291*wake;
        contact+=.61*exp(-du*du*8.4);
        contact+=.149*head.w*exp(-113.*dot(v-vec2(.463,.0),v-vec2(.463,.0)));
      }
      for(int j=0;j<5;j++){
        vec4 dip=dipMarks[j];
        float speed=j<2?.358:.277;
        ripple(interaction,crest,trough,world-dip.xy,dip.z,speed,.034,dip.w,along,time);
      }
      float shelter=smoothstep(.0,.066,depth);
      crest*=shelter;trough*=shelter;interaction*=shelter;
      vec2 gradient=swell.yz*exposure+interaction*.63;
      vec3 n=normalize(vec3(-gradient.x,1.,-gradient.y));
      float grazing=1.-clamp(abs(dot(viewDir,n)),0.,1.);
      float fresnel=.025+.975*pow(grazing,3.4);
      vec3 ray=reflect(-viewDir,n);

      // Longer, calmer colour masses read across the whole slice. The
      // physical lake floor and swimmers stay visible in both deep windows.
      vec3 bed=mix(vec3(.205,.682,.376),vec3(.015,.405,.348),smoothstep(.05,.62,depth));
      vec3 color=mix(bed,vec3(.006,.289,.354),smoothstep(.43,2.06,depth));
      color+=irradianceAt(vWorld+vec3(.0,.12,.0)).rgb*vec3(.044,.121,.068);
      color*=mix(vec3(.317,.568,.713),vec3(1.06,1.02,.962),direct)*mix(1.,.72,nearShelter);
      color+=vec3(.032,.087,.066)*swell.x*12.;
      // Project the soft part of the sky into the lake. Its reflection is
      // broader than the sharper local silhouettes and obeys the same normal.
      vec2 skyUV=(world+ray.xz*(6.2/max(.322,ray.y))+.61*cloudShift)*.0138+.517;
      vec3 vault=texture2D(openings,skyUV).rgb;
      float haze=smoothstep(.165,.94,.59*vault.r+.39*vault.b);
      vec3 sky=mix(vec3(.23,.533,.675),vec3(.773,.889,.896),haze);
      color=mix(color,sky,openWater*(.068+.413*fresnel)*(.47+.53*direct));
      color*=1.-min(.58,contact);

      // Reflected silhouettes share a displaced ray, without a competing,
      // oppositely displaced duplicate. Confine the blur to wave crests.
      vec2 uv=clipPos.xy/clipPos.w*vec2(-.5,.5)+.5;
      vec2 shift=vec2(dot(gradient,across),dot(gradient,along));
      vec2 distortion=reflectUV*shift*vec2(.72,.94)*(.812+.37*grazing);
      uv+=distortion;
      vec2 low=.51/mirrorSize;
      float inside=smoothstep(.0,.012,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
      vec4 ref=texture2D(mirrorMap,clamp(uv,low,1.-low));
      vec4 blur=texture2D(mirrorMap,clamp(uv+distortion*.41,low,1.-low));
      ref=mix(ref,blur,.18+.13*breezeStrength);
      float mask=ref.a*smoothstep(.0,.104,depth)*inside;
      vec3 echo=ref.rgb/max(.19,ref.a);
      echo=echo*vec3(.706,.819,.78)+vec3(.012,.043,.052);
      float calm=clamp(.679+.225*fresnel-.093*breezeStrength,.28,.901);
      color=mix(color,echo,mask*calm*(1.-.21*min(1.,crest+trough)));

      // A broken path of reflected light, projected from the fixed sun.
      // Clip individual strokes by the local crest, never a screen-space grid.
      vec3 disc=sunDisc;
      vec2 offset=world-disc.xz;
      float width=1.06+.216*length(offset);
      float crossTrack=dot(offset,across)/width;
      float path=exp(-crossTrack*crossTrack)*smoothstep(.0,5.41,dot(offset,along));
      float align=max(.0,dot(ray,solar));
      float sheen=dot(gradient,normalize(solar.xz))+.008*swell.x;
      float filterW=min(.037,.43*fwidth(sheen));
      // Short silver edges only on the windward slopes of wave groups.
      // A narrow line splits into small pools, fading to the mean at distance.
      float crestBand=swell.x*152.+dot(gradient,vec2(11.7,-6.4));
      float flank=smoothstep(.45,.97,crestBand);
      float silver=smoothstep(.019+.277*filterW,.054+filterW,sheen);
      float paint=silver*(.26+.74*flank);
      float threads=1.-smoothstep(.0,.106+filterW*5.,abs(sheen*20.-.414));
      float sparkle=flank*threads*breezeStrength*(1.-smoothstep(.011,.044,filterW));
      float shine=path*(.29+.71*pow(align,4.));
      float glints=direct*openWater*(paint*(.153+.63*shine+.128*breezeStrength)+sparkle*.38);
      glints*=1.-.58*mask;
      vec3 silverLight=vec3(.943,1.,.961);
      color+=silverLight*(.182*shine+.072*pow(align,30.))*direct*openWater*(.56+fresnel);
      color*=1.-.117*min(1.,trough);
      float rimEdge=min(10.-abs(p.x),7.30-abs(p.z+3.65));
      float edge=.16*(1.-smoothstep(.0,.014,rimEdge));
      float bank=(1.-smoothstep(.0,.027,abs(depth-.004)))*(.072+.17*direct);
      float foam=min(.772,glints+crest*.36+bank+edge);
      color=mix(color,mix(vec3(.653,.92,.862),vec3(.977,1.,.934),direct*(.3+.62*shine)),foam);
      float opacity=.262+.251*smoothstep(.0,1.21,depth)+.226*fresnel;
      float coat=opacity+foam*.56+mask*.216+.31*contact+.098*trough;
      // Rays leaving the rear cut have no lake bed behind them. Fill only
      // that wedge with subsurface colour, so the sky never bleeds through.
      vec2 wall=mix(vec2(-10.,-15.),vec2(10.,5.),step(vec2(0.),-viewDir.xz));
      vec2 travel=abs((wall-world)/max(abs(viewDir.xz),vec2(.0001)));
      float limit=min(travel.x,travel.y)*max(.001,viewDir.y);
      float rear=(1.-smoothstep(.0,max(.09,depth),limit))*smoothstep(.25,1.37,depth);
      coat=mix(coat,max(.91,coat),rear);
      color=mix(color,vec3(.016,.282,.399),rear*(.19+.29*(1.-direct)));
      gl_FragColor=vec4(daylight(color,vWorld),clamp(coat,.0,1.));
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
        float a=clockSec*.62831853;
        float u=p.x+p.z*1.37;
        float banks=.5+.24*sin(1.61*u+cos(1.48*d))+.25*sin(2.7*u-.55*sin(a));
        vec3 col=mix(vec3(.032,.81,.741),vec3(.003,.151,.28),smoothstep(.0,2.34,d));
        col+=vec3(.02,.14,.156)*banks*(1.-smoothstep(.14,1.47,d));
        float cap=(1.-smoothstep(.0,.042,d))*(.34+.39*smoothstep(.09,.88,cos(u*9.1+a)));
        col=mix(col,vec3(.75,1.,.94),cap);
        float alpha=.099+.137*smoothstep(.37,2.4,d)+cap*.46;
        gl_FragColor=vec4(col,alpha);
        #include <colorspace_fragment>
      }
    `}))
  side.renderOrder=3
  side.name='水下 · 浅岸'
  side.material.forceSinglePass=true
}
