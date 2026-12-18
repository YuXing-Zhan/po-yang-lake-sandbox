import {listen} from './marshEvents.js'
import * as T from 'three'
import {travel,step,windowed} from './rhythm.js'
import {Shapes,rgb} from './craft.js'
import {ground,vec,tau,PI,sin,cos,rand,Z_SCALE,seedShapes,surfaceAt,uniforms} from './land.js'

function hare(scene,x,z,s,angle,phase){
  const sense=listen(6.72,s>.98?.09:.23,1.57)
  const root=new T.Group()
  scene.add(root)
  root.position.set(x,ground(x,z),z*Z_SCALE);root.rotation.y=angle;root.scale.setScalar(s)
  const fur=0xc58a51,ear=0xb47843,chest=0xffebbe
  const body=new Shapes(),face=new Shapes(),irises=new Shapes()
  body.oval([-.05,.301,0],[.369,.277,.213],fur,3,.0,0,-.25,.18)
  body.oval([.11,.368,0],[.187,.249,.164],chest,2,0,0,.28,.19)
  const torso=new T.Group(),skull=new T.Group()
  root.add(torso);torso.add(skull)
  const padPaws=[]
  const tail=new Shapes()
  tail.oval([-.034,.034,0],[.102,.112,.102],0xfff0cc,2,.09)
  const bob=tail.finish(torso,{name:'野兔 · 短尾'})
  bob.position.set(-.38,.226,0)
  for(const k of [-1,1]){
    const hind=new Shapes(),fore=new Shapes()
    hind.oval([.019,-.057,0],[.199,.184,.108],0xb57c45,3,0,0,.68,.19)
    hind.oval([.141,-.214,.009*k],[.192,.049,.075],chest,2,.017)
    hind.oval([.032,-.185,0],[.082,.051,.061],ear,2)
    fore.stem([[0,0,0],[.022,-.181,.006*k],[.081,-.25,-.01*k]],
      [.056,.047,.038],[fur,ear,chest],7)
    fore.oval([.093,-.268,-.009*k],[.106,.039,.047],chest,2)
    for(let j=-1;j<=1;j++){
      fore.oval([.163,-.276,k*.018*j],[.038,.021,.018],0xffedce,1)
      hind.oval([.292,-.221,k*.028*j],[.046,.028,.025],0xffebc5,1)
    }
    const front=fore.finish(root,{name:'野兔 · 前足'})
    const back=hind.finish(root,{name:'野兔 · 后足'})
    padPaws.push({front,back,k})
    for(let j=0;j<5;j++)body.oval([-.285+.056*j,.488+.036*sin(2*j),.081*k],
      [.045,.014,.014],j%2?0xb87844:0xd5a16b,1,0,0,-.18)
  }
  body.finish(torso,{name:'草坡 · 野兔'})
  skull.position.set(.232,.545,.0)
  face.oval([0,0,0],[.213,.184,.169],fur,3,0,0,-.28,.17)
  face.oval([.117,-.066,0],[.135,.082,.123],chest,2)
  const snout=new Shapes()
  snout.oval([0,0,0],[.031,.023,.031],0x633828,2)
  for(const side of [-1,1])for(let k=0;k<3;k++){
    const h=-.014+k*.014
    snout.stem([[-.022,-.012,.041*side],[-.017,h,.11*side],[-.037,h*2+.009,.173*side]],
      [.0024,.0018,.0006],0xf6e5bd,3)
  }
  const nose=snout.finish(skull,{name:'野兔 · 鼻与须',cast:false})
  nose.position.set(.235,-.04,0)
  const ears=[]
  for(const k of [-1,1]){
    const flap=new Shapes()
    flap.oval([-.044,.173,0],[.079,.233,.049],ear,2,0,0,.23,.26)
    flap.oval([-.008,.181,.018*k],[.053,.178,.04],0xf1b18c,2,0,0,.22,.11)
    flap.oval([-.089,.354,0],[.048,.074,.04],0x574339,2,0,0,.22,.2)
    const o=flap.finish(skull,{name:'兔耳'})
    o.position.set(-.075,.121,k*.072)
    ears.push(o)
    face.oval([.079,.032,.148*k],[.045,.051,.016],0x744223,2)
    irises.oval([.082,0,.156*k],[.033,.038,.013],0x212f38,2)
    irises.oval([.088,.016,.169*k],[.012,.013,.006],0xffffff,1)
  }
  face.finish(skull,{name:'野兔 · 脸'})
  const eyes=irises.finish(skull,{cast:false,name:'野兔 · 眼睛'})
  eyes.position.y=.033
  return t=>{
    const a=t*tau/10+phase
    const u=(t+phase*1.518)%10
    const out=step(u,1.24,.61),back=step(u,6.15,.67)
    const jump=out.arch+back.arch
    const pre=step(u,.963,.36).arch+step(u,5.886,.364).arch
    const settle=step(u,1.78,.326).arch+step(u,6.728,.312).arch
    const pivotA=step(u,3.76,1.16),pivotB=step(u,8.116,1.21)
    const turn=pivotA.f-pivotB.f
    const shuffle=pivotA.arch+pivotB.arch
    const reach=(out.f-back.f)*(s>.98?.47:.287)
    const yaw=angle+PI*turn
    const tx=x+reach*cos(angle)+.059*shuffle*cos(yaw)
    const tz=z-(reach*sin(angle)+.052*shuffle*sin(yaw))/Z_SCALE
    const crouch=pre*.69+settle*.45
    const launch=jump*(1.06-2.*(out.arch>0?out.f:back.f))
    const breathing=.009*sin(3*a)+.003*cos(4*a)
    landPose(root,tx,tz,yaw,.21*jump+.027*shuffle,s)
    const lowered=.032*crouch
    torso.position.y=breathing-lowered
    torso.rotation.z=.26*launch-.053*pre+.041*settle
    torso.scale.y=1+.012*sin(a*3)-.074*crouch-.029*jump
    torso.scale.x=1+.09*jump-.043*crouch
    for(const {front,back:knee,k} of padPaws){
      const walk=shuffle*sin(6*PI*turn)*k
      const frontReach=jump*(.59-.81*launch)+.11*walk
      front.position.set(.174+.047*jump,.307+.042*jump+Math.max(0,walk)*.078,.092*k)
      front.rotation.z=frontReach
      knee.position.set(-.158-.049*jump,.264+.057*jump+Math.max(0,-walk)*.069,.129*k)
      knee.rotation.z=-.61*jump-.51*launch-.108*walk
      knee.rotation.y=.093*walk
    }
    const cue=sense(tx,tz*Z_SCALE,yaw)
    const listenUp=cue.alert*(1-jump)
    const nibble=(step(u,2.219,1.456).arch+step(u,7.014,.97).arch)*(1-.87*listenUp)
    const sniff=.5+.5*sin(22*a+.6*sin(4*a))
    skull.position.set(.232+.035*nibble,.545-.148*nibble,0)
    skull.rotation.y=.18*sin(2*a)-.19*shuffle
    skull.rotation.z=-.128+.085*cos(2*a)+.042*sin(3*a)-.854*nibble+.058*sniff*nibble-.09*launch
    nose.position.y=-.04+.011*sniff*(1.-jump)
    nose.scale.y=.87+.24*sniff
    eyes.scale.y=1-.976*Math.max(0,cos(a*2))**72
    bob.rotation.z=.26*sin(a*4)+.42*jump
    ears[0].rotation.x=-.32+.09*sin(2*a)
    ears[0].rotation.z=.16+.35*Math.max(0,sin(a*3))**14+.48*jump+.09*launch
    ears[1].rotation.x=.18+.093*cos(2*a)
    ears[1].rotation.z=.06+.21*Math.max(0,sin(a*3-.82))**13+.41*jump-.09*launch
    skull.position.y+=.069*listenUp
    skull.rotation.y+=.352*cue.turn*(1-jump)
    skull.rotation.z+=.18*listenUp
    ears[0].rotation.x+=.266*listenUp+.139*cue.turn
    ears[1].rotation.x-=.169*listenUp-.122*cue.turn
    ears[0].rotation.z-=.262*listenUp
    ears[1].rotation.z-=.129*listenUp
    uniforms.shoreLife.value[s>.98?0:1].set(tx,tz*Z_SCALE,s*(.328+.117*jump),.58-.39*jump)
  }
}

function kingfisher(scene){
  const sense=listen(9.25,.047,1.86)
  const bough=new Shapes(),bird=new Shapes(),beak=new Shapes()
  const base=vec(-3.86,ground(-3.86,1.57)-.02,1.57*Z_SCALE)
  const tip=vec(-3.28,.884,1.66*Z_SCALE)
  const join=base.clone().lerp(tip,.46).add(vec(.078,.05,.04))
  bough.stem([base,join,tip,tip.clone().add(vec(.253,.048,-.083))],[.071,.047,.028,.016],0x744831,8)
  bough.stem([join,join.clone().add(vec(.03,.28,-.062)),join.clone().add(vec(-.164,.378,-.148))],[.04,.024,.007],0x8a623a,6)
  bough.finish(scene,{name:'临水枯枝'})
  const perch=new T.Group()
  perch.position.copy(tip);scene.add(perch);perch.rotation.y=-.36
  const aqua=0x0c949e,blue=0x15547a,orange=0xff8b28
  bird.oval([-.043,.155,0],[.137,.199,.121],blue,3,0,0,-.42)
  bird.oval([.018,.15,.003],[.104,.153,.114],orange,3,0,0,-.47)
  for(const s of [-1,1]){
    bird.oval([-.107,.218,s*.069],[.169,.074,.069],aqua,2,0,0,.84)
    bird.oval([-.113,.184,s*.103],[.156,.044,.039],0x1280ad,2,0,0,.86)
    bird.stem([[-.01,.091,s*.04],[.012,.013,s*.041],[.061,.006,s*.035]],[.014,.011,.008],orange,6)
  }
  bird.stem([[-.116,.126,0],[-.237,.079,0],[-.317,.048,0]],[[.046,.062],[.031,.053],[.007,.035]],blue,7)
  bird.finish(perch,{name:'翠鸟 · 覆羽',lightness:1.28})
  beak.oval([0,0,0],[.159,.133,.129],aqua,3)
  beak.oval([.037,-.078,0],[.087,.069,.099],0xffeed7,2)
  beak.stem([[.101,-.037,0],[.188,-.041,0],[.391,-.055,0]],[[.046,.056],[.027,.031],.002],0x233344,8)
  for(const s of [-1,1]){
    beak.oval([.001,-.016,.116*s],[.102,.053,.018],orange,2,0,0,.36)
    beak.oval([.058,.013,.119*s],[.03,.031,.013],0x142937,2)
    beak.oval([.066,.023,.131*s],[.009,.009,.006],0xffffff,1)
  }
  const head=beak.finish(perch,{name:'翠鸟 · 长喙',lightness:1.19})
  head.position.set(.017,.336,0)
  return t=>{
    const a=t*tau/10
    const f=step(t,2.81,.48),b=step(t,6.81,.49),x=f.f-b.f
    perch.position.copy(tip).add(vec(.179*x,.034*x+.115*(f.arch+b.arch),-.060*x))
    perch.rotation.y=-.36+.28*(windowed(t,4.11,.51)-windowed(t,6.45,.38))
    head.rotation.y=.15*sin(2*a)-.36*Math.max(cos(a*2+.6),0)**5
    head.rotation.z=-.12-.28*Math.max(0,sin(a))**4
    const cue=sense(tip.x,tip.z,perch.rotation.y)
    head.rotation.y=head.rotation.y*(1-cue.alert)+.74*cue.turn
    head.rotation.z-=.29*cue.alert
    head.position.x=.017+.052*cue.alert
    head.position.y=.336-.029*cue.alert
  }
}
// Use the local slope under each animal for the two independent tilt axes.
function landPose(root,x,z,angle,lift,s){
  const sample=(a,b)=>surfaceAt(x+a*cos(angle)+b*sin(angle),z+(b*cos(angle)-a*sin(angle))/Z_SCALE)
  const r=.185*s,dx=sample(r,0)-sample(-r,0),dz=sample(0,r)-sample(0,-r)
  const y=.51*sample(0,0)+.1225*(sample(r,0)+sample(-r,0)+sample(0,r)+sample(0,-r))
  root.position.set(x,y+lift,z*Z_SCALE)
  root.rotation.set(-.33*Math.tanh(dz/(r*.77)),angle,.33*Math.tanh(dx/(r*.77)),'YXZ')
}
function softshell(scene,x,z,s,index){
  const sense=listen(5.84,.149+index*.132,2.04)
  const root=new T.Group()
  root.name='中华鳖 · 滩缘'
  root.scale.setScalar(s);root.rotation.order='YXZ'
  scene.add(root)
  const shell=new Shapes(),face=new Shapes(),iris=new Shapes()
  const olive=0x626d45
  // The unsegmented, leathery carapace continues into a flexible flat rim.
  shell.oval([-.026,.071,0],[.331,.053,.269],0xe7ca8b,3,0,0,-.009,.16)
  shell.oval([-.033,.096,0],[.354,.041,.289],0x74743c,3,.025,0,0,.13)
  shell.oval([-.024,.105,0],[.305,.126,.244],olive,4,.018,0,.022,.22)
  for(let i=0;i<27;i++){
    const t=i*2.4,f=.21+.65*((i*5)%27)/27
    const px=cos(t)*f*.305-.024,pz=sin(t)*f*.244
    const py=.105+.126*Math.sqrt(1-f*f)
    const k=.008+.012*(1+sin(2.42*i))
    shell.oval([px,py,pz],[k,.0034,k*.84],i%3?0x475336:0x958e53,1,.073,0,-.29*f*cos(t),.13)
  }
  shell.stem([[-.288,.069,0],[-.381,.066,.021],[-.418,.054,.028]],[.032,.018,.002],0x6c6e43,7)
  shell.finish(root,{name:'中华鳖 · 革质背甲与裙边',flat:.079})
  const feet=[]
  for(const k of [-1,1])for(const l of [-1,1]){
    const limb=new Shapes()
    limb.oval([-.012,.011,0],[.087,.038,.072],0x6e7445,2)
    limb.stem([[-.039,.01,0],[.018,-.003,l*.043],[.072,-.01,l*.061]],[.041,.036,.022],olive,6)
    limb.oval([.063,-.009,l*.061],[.072,.022,.063],0x88834c,1)
    for(let j=-1;j<=1;j++){
      const toe=[.091,-.012,l*(.052+j*.024)]
      limb.stem([toe,[.128,-.017,l*(.06+j*.032)],[.148-.009*j*j,-.023,l*(.066+j*.039)]],[.012,.008,.001],0xe2cd94,4)
    }
    const arm=limb.finish(root,{name:'中华鳖 · 蹼与趾'})
    feet.push([arm,k,l])
  }
  const neck=new T.Group()
  root.add(neck)
  face.stem([[-.128,.0,0],[.024,.008,0],[.115,.031,0],[.183,.041,0]],
    [.068,.057,.059,.046],[0x525a37,0x82844b,0x939455,0x737e52],9)
  face.oval([.146,.05,0],[.109,.072,.071],0x8b955a,3)
  face.oval([.174,.031,0],[.098,.039,.064],0xd1bb80,2)
  face.stem([[.19,.061,0],[.264,.062,0],[.304,.083,0]],[.049,.026,.019],0x8d935f,9)
  for(const l of [-1,1]){
    face.oval([.306,.085,.009*l],[.005,.006,.005],0x343926,1)
    face.oval([.177,.083,l*.061],[.022,.022,.014],0xd0b66c,2)
    iris.oval([.178,0,l*.07],[.014,.015,.009],0x18342e,2)
    iris.oval([.182,.006,l*.078],[.004,.004,.003],0xffffff,0)
    face.stem([[.149,.023,l*.06],[.21,.032,l*.058],[.266,.049,l*.02]],[.003,.004,.001],0x534b37,4)
  }
  face.finish(neck,{name:'中华鳖 · 吻突与颈部'})
  const eye=iris.finish(neck,{name:'中华鳖 · 眼',cast:false})
  eye.position.y=.084
  return t=>{
    const {angle:a,speed}=travel(t,1.996*index+1.45,2.73,1.22)
    const b=t*tau*.1+index*2.01
    const rx=.153*s,rz=.133*s
    const mx=x-rx*sin(a),mz=z-rz*cos(a)/Z_SCALE
    const yaw=-Math.atan2(rz*sin(a),-rx*cos(a))
    const lift=.008*speed*cos(a*8)
    landPose(root,mx,mz,yaw,lift,s)
    const damp=.78+.22*cos(2*b)
    for(const [foot,k,l] of feet){
      const phase=4*a+(l===k?0:PI)
      const swing=sin(phase)*speed
      const step=Math.max(0,cos(phase))**2*speed
      foot.position.set(.161*k+.066*swing,.041+.041*step,.183*l)
      foot.rotation.y=-l*((k<0?2.22:.55)+.39*swing)
      foot.rotation.z=-.071+.108*step
    }
    neck.position.set(.17+.057*speed-.051*Math.max(0,cos(b))**8,.097+.021*cos(b),.006)
    neck.rotation.z=.067+.22*(1-speed)*damp+.06*sin(b*2)
    neck.rotation.y=.15*cos(a*4)+.27*cos(b)
    const cue=sense(mx,mz*Z_SCALE,yaw)
    neck.position.x-=.078*cue.alert
    neck.position.y-=.032*cue.alert
    neck.rotation.y+=.39*cue.turn
    eye.scale.y=1-.96*Math.max(0,cos(b*2))**61
    uniforms.shoreLife.value[index+2].set(mx,mz*Z_SCALE,s*.308,.61)
  }
}
export function fauna(scene){
  seedShapes(38217)
  const poses=[hare(scene,4.71,-3.03,1.15,-2.52,.44),hare(scene,5.42,-3.27,.91,-1.96,2.17),
    kingfisher(scene),softshell(scene,8.37,-2.988,1.038,0),softshell(scene,9.26,-2.877,.776,1)]
  return t=>{for(const f of poses)f(t)}
}
