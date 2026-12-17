import * as T from 'three'
import {ground,Z_SCALE,vec,uniforms,clamp,smooth,cos,sin,tau,PI,geo,put} from './land.js'
import {Shapes,toon} from './craft.js'
import {step} from './rhythm.js'
import {shade} from './lights.js'

const white=0xfff9e7, pearl=0xfffef7, shadeBlue=0xd5e4ea, blush=0xf25238, ink=0x243545
const rad=PI/180
function crane(scene,x,z,angle,size,drinks){
  const root=new T.Group()
  root.position.set(x,0,z*Z_SCALE)
  root.rotation.y=angle
  root.scale.setScalar(size)
  scene.add(root)
  const breast=new T.Group()
  root.add(breast)
  breast.position.y=.635
  const plumage=new Shapes(), feet=new Shapes(), cheek=new Shapes(),eyes=new Shapes()
  plumage.oval([-.031,0,0],[.427,.208,.196],white,4,0,0,.067,.13)
  // Soft pointed rump and layered scapulars, the dark primaries tucked under the white mantle.
  plumage.stem([[-.15,.07,0],[-.327,.097,0],[-.56,.072,0]],[[.146,.17],[.107,.127],[.018,.032]],pearl,14)
  for(let s of [-1,1]){
    plumage.oval([-.103,.036,s*.115],[.353,.168,.109],shadeBlue,3,0,0,.06,.11)
    for(let j=0;j<4;j++){
      const b=j/3
      plumage.oval([-.389+b*.021,.025+b*.071,s*(.084+.063*b)],[.179,.039,.038],j===0?ink:0x384657,2,0,0,.32-.25*b,.21)
    }
    for(let j=0;j<7;j++){
      const b=j/6
      plumage.oval([-.202+.236*b,-.013+.044*b,s*(.14+.054*sin(PI*b))],[.23-b*.087,.074,.048],j%2?0xf3f6f3:0xfff9ec,2,0,0,.27+b*.48,.14)
    }
    plumage.oval([-.109,.102,s*.13],[.341,.136,.102],pearl,3,0,0,.045,.09)
    const hip=.025*s
    const ankle=drinks?s*.099:s*.055
    const heel=drinks?s*.141:s*.064
    const gx=x+(heel*cos(angle)+s*.072*sin(angle))*size
    const gz=z+(s*.072*cos(angle)-heel*sin(angle))*size/Z_SCALE
    const low=ground(gx,gz)/size-.024
    const a=vec(hip,.56,s*.072),b=vec(ankle-.046,.253,s*.077),f=vec(heel,low,s*.086)
    const legStart=feet.b.length
    feet.stem([a,b,f],[.027,.021,.017],[0xbb5442,0xeb6959,0xad6860],9)
    feet.oval(b,[.024,.032,.023],0xcd5444,1)
    for(const j of [-1,0,1])feet.stem([f,f.clone().add(vec(.118,.018,j*.06))],[.018,.007],0xcf7759,5)
    for(let k=legStart;k<feet.b.length;k++)feet.b[k]=s
  }
  plumage.finish(breast,{name:'白鹤 · 覆羽',lightness:1.035,flat:.036})
  const legs=feet.finish(root,{name:'白鹤 · 足'})
  const stride={value:new T.Vector4()}
  legs.material.uniforms.stride=stride
  legs.material.vertexShader='uniform vec4 stride;\n'+legs.material.vertexShader.replace(/float gust=[\s\S]*?tint=color;/,`
    vec2 shift=bend>0.?stride.xy:stride.zw;
    p.xy+=shift*(1.-smoothstep(.01,.54,p.y));
    tint=color;`)
  const head=new T.Group()
  root.add(head)
  cheek.oval([.0,0,0],[.138,.113,.107],pearl,4,0,0,0,.09)
  cheek.oval([.059,.016,0],[.104,.088,.106],blush,3,0,0,.15,.12)
  cheek.stem([[.097,-.003,0],[.181,-.011,0],[.316,-.012,0],[.397,-.008,0]],[[.044,.047],[.037,.032],[.022,.014],[.003,.002]],[0xe84c37,0xec6b44,0xf99652,0x753534],10)
  for(const side of [-1,1]){
    cheek.oval([.069,.028,.104*side],[.033,.035,.008],0xde5131,2)
    eyes.oval([.069,0,.108*side],[.023,.023,.009],ink,2)
    eyes.oval([.076,.006,.117*side],[.007,.007,.003],0xffffff,1)
    cheek.stem([[.14,-.013,side*.038],[.28,-.017,side*.022],[.389,-.01,side*.004]],[.004,.003,.001],0x913023,5)
  }
  cheek.finish(head,{name:'白鹤 · 朱颜',lightness:1.09,flat:.025})
  const pupil=eyes.finish(head,{name:'白鹤 · 眼',cast:false,lightness:1.23})
  pupil.position.y=.028
  // Fixed-length segments bend in sequence so the neck cannot stretch during a dip.
  const upright=[30,55,79,96,106,104,95,88,73,51,27,8]
  const low=[32,13,1,-6,-14,-24,-27,-36,-43,-51,-63,-69]
  const count=12
  const v=[],colors=[],idx=[],wind=[]
  for(let j=0;j<=12;j++)for(let k=0;k<count;k++){
    v.push(0,0,0);colors.push(1,.984,.922);wind.push(0)
    if(j>0){
      const u=(j-1)*count+k,w=(j-1)*count+(k+1)%count
      idx.push(u,w,u+count,w,w+count,u+count)
    }
  }
  const mesh=geo(v,colors,idx,wind),attr=mesh.attributes.position
  const neck=shade(put(root,mesh,toon(1.056,.02)))
  neck.name='白鹤 · 颈';neck.frustumCulled=false
  attr.setUsage(T.DynamicDrawUsage)
  const tip=vec(.397,-.008,0)
  let contact=vec()
  function pose(dip,phase){
    const lift=.006*sin(phase*2.)*(1-dip)
    breast.position.y=.635+lift
    let px=.329,py=.68+lift
    for(let j=0;j<=12;j++){
      const k=Math.min(j,11)
      const aa=(upright[k]*(1-dip)+low[k]*dip+(1-dip)*1.6*sin(phase+.24*k))*rad
      if(j>0){
        const ab=(upright[j-1]*(1-dip)+low[j-1]*dip+(1-dip)*1.6*sin(phase+.24*(j-1)))*rad
        px+=cos(ab)*.079;py+=sin(ab)*.079
      }
      const r=.059+.06*Math.exp(-j*.52)+.013*smooth((j-9)/3)
      for(let f=0;f<count;f++){
        const a=f/count*tau
        attr.setXYZ(j*count+f,px-r*cos(a)*sin(aa),py+r*cos(a)*cos(aa),r*sin(a))
      }
    }
    attr.needsUpdate=true;mesh.computeVertexNormals()
    head.position.set(px,py,0)
    head.rotation.order='YXZ'
    head.rotation.y=(drinks?.064:-.12)*(1-dip)*sin(phase)
    head.rotation.z=(-8-53*dip+3*sin(2*phase)*(1-dip))*rad
    const blink=Math.pow(Math.max(0,cos(phase*2.)),120)
    pupil.scale.y=1-.97*blink
  }
  if(drinks){
    pose(1,0)
    contact=head.localToWorld(tip.clone())
    uniforms.bill.value.set(contact.x,contact.z,-10)
  }
  return t=>{
    const cycle=t%10
    const phase=cycle*tau/10+(drinks?1.13:4.9)
    const rest=.37+.013*sin(phase*2.)
    const dip=drinks?
     rest+(1-rest)*(smooth((cycle-2.14)/2.25)-smooth((cycle-4.82)/2.89)):
     .012+.072*(1+sin(phase))
    // One short wading step, then a pause. Both feet are planted during the dip.
    const u=drinks?cycle:(cycle+6.62)%10
    const a=step(u,.27,.65),b=step(u,.89,.67),c=step(u,7.91,.71),d=step(u,8.58,.7)
    const v=a.f-d.f,w=b.f-c.f
    const center=(v+w)*.5
    const amplitude=drinks?.146:.123
    const length=amplitude*(center-(drinks?1:0))
    root.position.set(x+length*cos(angle),0,z*Z_SCALE-length*sin(angle))
    stride.value.set((v-center)*amplitude/size,.143*(a.arch+d.arch),(w-center)*amplitude/size,.147*(b.arch+c.arch))
    pose(dip,phase)
    if(drinks)uniforms.bill.value.z=cycle-4.22
  }
}
export function cranes(scene){
  const a=crane(scene,.68,1.275,-.19,1.10,true)
  const b=crane(scene,3.02,.49,-2.7,1.04,false)
  return t=>{a(t);b(t)}
}
