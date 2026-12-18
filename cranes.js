import {listen} from './marshEvents.js'
import * as T from 'three'
import {ground,Z_SCALE,vec,uniforms,clamp,smooth,cos,sin,tau,PI,geo,put} from './land.js'
import {Shapes,toon} from './craft.js'
import {step} from './rhythm.js'
import {shade} from './lights.js'

const white=0xfff9e7, pearl=0xfffef7, shadeBlue=0xd5e4ea, blush=0xf25238, ink=0x243545
const rad=PI/180
function crane(scene,x,z,angle,size,drinks){
  const sense=listen(6.33,drinks?.195:.104,1.42)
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
    const low=ground(gx,gz)/size+.006
    const a=vec(hip,.56,s*.072),b=vec(ankle-.046,.253,s*.077),f=vec(heel,low,s*.086)
    const legStart=feet.b.length
    feet.stem([a,b,f],[.027,.021,.017],[0xbb5442,0xeb6959,0xad6860],9)
    feet.oval(b,[.024,.032,.023],0xcd5444,1)
    for(const j of [-1,0,1]){
      const toe=f.clone().add(vec(.14-.031*j*j,.007,j*.071))
      feet.stem([f,f.clone().lerp(toe,.68).add(vec(0,.006,0)),toe],[.016,.01,.004],[0xc86752,0xdb8564,0x713632],6)
    }
    for(let k=legStart;k<feet.b.length;k++)feet.b[k]=s
  }
  plumage.finish(breast,{name:'白鹤 · 覆羽',lightness:1.035,flat:.036})
  const legs=feet.finish(root,{name:'白鹤 · 足'})
  const stride={value:new T.Vector4()}
  legs.material.uniforms.stride=stride
  legs.material.vertexShader='uniform vec4 stride;\n'+legs.material.vertexShader.replace(/float gust=[\s\S]*?tint=color;/,`
    vec2 shift=bend>0.?stride.xy:stride.zw;
    float low=1.-smoothstep(.028,.56,p.y);
    float joint=1.-smoothstep(.0,.27,abs(p.y-.256));
    p.x+=shift.x*low-.51*shift.y*joint;
    p.y+=shift.y*low;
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
  const count=16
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
  let bead=null,release=vec(2.142,.127,2.03)
  function pose(dip,phase){
    const lift=.006*sin(phase*2.)*(1-dip)
    breast.position.y=.635+lift
    breast.rotation.z=-.104*dip+.014*sin(phase*2.)
    breast.scale.y=1+.016*sin(phase*3.)*(1-dip)
    let px=.329,py=.68+lift
    for(let j=0;j<=12;j++){
      const k=Math.min(j,11)
      const next=(upright[k]*(1-dip)+low[k]*dip+(1-dip)*1.6*sin(phase+.24*k))*rad
      const prev=Math.max(0,k-1)
      const aa=(next+(upright[prev]*(1-dip)+low[prev]*dip+(1-dip)*1.6*sin(phase+.24*prev))*rad)*.5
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
    const mist=new Shapes()
    mist.oval([0,0,0],[.012,.017,.012],0x9febe5,1)
    mist.oval([.001,.004,.009],[.005,.007,.004],0xfffee1,1)
    bead=mist.finish(scene,{name:'鹤喙 · 一滴水',cast:false,lightness:1.26})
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
    stride.value.set((v-center)*amplitude/size,.162*(a.arch+d.arch),(w-center)*amplitude/size,.164*(b.arch+c.arch))
    pose(dip,phase)
    const cue=sense(root.position.x,root.position.z,angle)
    head.rotation.y+=.43*cue.turn*(1-dip)
    head.rotation.z-=.214*cue.alert*(1-dip)
    for(const side of [-1,1]){
      const k=side<0?0:1
      const fx=(side*(drinks?.141:.064)+(side>0?stride.value.x:stride.value.z))*size
      const fz=side*.085*size
      const firstEnd=k?.92:1.56,secondEnd=k?9.28:8.62
      const lastStep=Math.min((u-firstEnd+10)%10,(u-secondEnd+10)%10)
      uniforms.feet.value[(drinks?0:2)+k].set(root.position.x+fx*cos(angle)+fz*sin(angle),
        root.position.z+fz*cos(angle)-fx*sin(angle),lastStep,side>0?stride.value.y:stride.value.w)
    }
    if(drinks){
      uniforms.bill.value.z=cycle-4.22
      const age=cycle-5.535
      bead.visible=age>-.439&&age<.161
      if(!bead.visible){
        bead.position.set(2.13,.002,2.025)
        bead.scale.setScalar(0)
      }else{
        if(age<=0)bead.position.copy(head.localToWorld(tip.clone())).add(vec(0,-.014,0))
        else bead.position.set(release.x+.172*age,release.y-4.9*age*age,release.z)
        const gain=smooth((age+.439)/.23)*(1-smooth((age-.146)/.015))
        bead.scale.set(gain,gain*(1+.24*smooth(age/.12)),gain)
      }
      uniforms.drip.value.set(2.17,2.03,age-.161)
    }
  }
}
export function cranes(scene){
  const a=crane(scene,.68,1.275,-.19,1.10,true)
  const b=crane(scene,3.02,.49,-2.7,1.04,false)
  return t=>{a(t);b(t)}
}
