import * as T from 'three'
import {travel,step,windowed} from './rhythm.js'
import {Shapes,rgb} from './craft.js'
import {ground,vec,tau,sin,cos,rand,Z_SCALE,seedShapes} from './land.js'

function hare(scene,x,z,s,angle,phase){
  const root=new T.Group()
  scene.add(root)
  root.position.set(x,ground(x,z),z*Z_SCALE);root.rotation.y=angle;root.scale.setScalar(s)
  const fur=0xc58a51,ear=0xb47843,chest=0xffebbe
  const body=new Shapes(),face=new Shapes(),irises=new Shapes()
  body.oval([-.05,.301,0],[.369,.277,.213],fur,3,.0,0,-.25,.18)
  body.oval([.11,.368,0],[.187,.249,.164],chest,2,0,0,.28,.19)
  body.oval([-.403,.263,0],[.118,.13,.118],0xfff0cc,2,.12)
  for(const k of [-1,1]){
    body.oval([-.131,.207,.126*k],[.213,.194,.109],0xb98049,2,0,0,.68,.19)
    body.oval([.017,.103,.134*k],[.209,.063,.076],chest,2,.026)
    body.stem([[.183,.33,.098*k],[.206,.138,.092*k],[.287,.073,.083*k]],[.058,.044,.043],fur,7)
    body.oval([.273,.078,.086*k],[.117,.044,.051],chest,2)
  }
  body.finish(root,{name:'草坡 · 野兔'})
  const skull=new T.Group()
  root.add(skull);skull.position.set(.232,.545,.0)
  face.oval([0,0,0],[.213,.184,.169],fur,3,0,0,-.28,.17)
  face.oval([.117,-.066,0],[.135,.082,.123],chest,2)
  face.oval([.235,-.04,0],[.032,.026,.035],0x633828,2)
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
    const out=step(u,1.14,.6),back=step(u,6.04,.64)
    const up=out.arch+back.arch
    const turn=windowed(u,4.03,.92)-windowed(u,8.43,.97)
    const reach=(out.f-back.f)*(s>.98?.51:.29)
    const tx=x+reach*cos(angle),tz=z-reach*sin(angle)/Z_SCALE
    root.position.set(tx,ground(tx,tz)+up*.206,tz*Z_SCALE)
    root.rotation.y=angle+Math.PI*turn
    root.rotation.z=.11*up*sin(u*8.)
    skull.rotation.y=.27*sin(a)
    skull.rotation.z=-.14+.115*cos(2*a)+.056*sin(3*a)-.40*Math.max(0,cos(a*2+.8))**10
    eyes.scale.y=1-.98*Math.max(0,cos(a*2))**107
    ears[0].rotation.x=-.32+.09*sin(2*a)
    ears[0].rotation.z=.16+.35*Math.max(0,sin(a*3))**14
    ears[1].rotation.x=.18+.093*cos(2*a)
    ears[1].rotation.z=.06+.21*Math.max(0,sin(a*3-.82))**13
  }
}

function kingfisher(scene){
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
  }
}
function turtle(scene,x,z,s){
  const root=new T.Group()
  root.position.set(x,ground(x,z)+.077,z*Z_SCALE)
  root.scale.setScalar(s);root.rotation.y=-2.76
  scene.add(root)
  const body=new Shapes(),face=new Shapes()
  body.oval([-.018,.132,0],[.307,.181,.244],0x41482f,3)
  body.oval([0,.097,0],[.315,.087,.25],0xe5ae59,3)
  for(let i=0;i<8;i++){
    const a=i*tau/8
    body.oval([.213*cos(a)-.019,.197,.164*sin(a)],[.104,.062,.092],i%2?0x627043:0x746937,1)
  }
  body.oval([-.018,.278,0],[.149,.065,.126],0x77813e,2)
  const feet=[]
  for(const k of [-1,1]){
    for(const l of [-1,1]){
      const flipper=new Shapes()
      flipper.oval([0,0,0],[.106,.059,.097],0x688447,2)
      feet.push([flipper.finish(root,{name:'水龟 · 足',cast:false}),k,l])
    }
    face.oval([.128,.042,.082*k],[.023,.024,.01],0x192e2f,1)
    face.stem([[.056,-.007,.081*k],[.129,-.006,.094*k],[.19,.01,.061*k]],[.01,.011,.007],0xe8cb5f,5)
  }
  body.finish(root,{name:'滩石 · 水龟'})
  face.oval([.088,.021,0],[.154,.096,.096],0x809147,2)
  const head=face.finish(root,{name:'水龟 · 颈部'})
  return t=>{
    const a=t*tau/10
    const u=(t+(s>1?0:3.3))%10
    const q=step(u,.74,2.44),r=step(u,5.69,2.36)
    const distance=(q.f-r.f)*(s>1?.31:.22),walk=q.arch+r.arch
    const mx=x-distance,mz=z+.05*sin(distance*6)
    root.position.set(mx,ground(mx,mz)+.046+.011*walk*cos(12*a),mz*Z_SCALE)
    root.rotation.y=-2.96+Math.PI*(windowed(u,3.66,1.18)-windowed(u,8.32,1.23))
    for(const [foot,k,l] of feet){
      const swing=walk*sin(8*a)*l*k
      foot.position.set(.201*k+.055*swing,.019+.045*Math.max(0,swing),.166*l)
    }
    head.position.set(.219+.031*sin(a)-.076*Math.max(0,cos(a))**9,.098+.032*cos(a),.008)
    head.rotation.z=.27+.18*sin(a)
    head.rotation.y=.31*cos(a)
  }
}

export function fauna(scene){
  seedShapes(38217)
  const poses=[hare(scene,4.71,-3.03,1.15,-2.52,.44),hare(scene,5.42,-3.27,.91,-1.96,2.17),
    kingfisher(scene),turtle(scene,8.57,-2.94,1.24),turtle(scene,9.22,-2.82,.85)]
  return t=>{for(const f of poses)f(t)}
}
