import {lakeWind,windAt} from './wind.js'
import * as T from 'three'
import {Shapes,rgb} from './craft.js'
import {vec,cos,sin,tau,rand,seedShapes,uniforms,ground,Z_SCALE} from './land.js'

// A pair of egrets with tucked necks. Each wing has a shoulder and a flexible wrist.
function egret(scene,i){
  const root=new T.Group()
  scene.add(root);root.scale.setScalar(i?.77:1.04)
  const breast=new Shapes(),white=0xfffef0,shade=0xb2d4e2,slate=0x35454e
  breast.oval([0,.014,0],[.337,.126,.134],white,3,0,0,.0,.17)
  breast.stem([[-.18,.051,0],[-.38,.043,0],[-.49,.061,0]],[[.1,.091],[.056,.094],[.008,.086]],white,9)
  breast.stem([[.146,-.017,0],[.307,-.037,0],[.333,.021,0],[.281,.094,0],[.307,.168,0],[.411,.194,0]],[.116,.085,.059,.053,.049,.059],white,10)
  breast.oval([.478,.182,0],[.13,.078,.077],white,3)
  breast.stem([[.545,.18,0],[.65,.153,0],[.867,.099,0]],[[.034,.028],[.028,.023],.002],[0xf0a629,0xf5a329,0x5c4736],9)
  const parts=[]
  for(const side of [-1,1]){
    breast.stem([[-.199,-.015,.042*side],[-.481,-.029,.042*side],[-.72,-.038,.048*side],[-.84,-.048,.073*side]],[.021,.014,.016,.007],[slate,slate,slate,0xcea650],6)
    breast.oval([.507,.201,.067*side],[.021,.022,.012],0x1c273d,1)
    breast.oval([.513,.208,.08*side],[.009,.009,.005],0xfff9d8,1)
    const shoulder=new T.Group(),wrist=new T.Group()
    shoulder.position.set(.04,.09,side*.056)
    root.add(shoulder);shoulder.add(wrist)
    wrist.position.set(.028,.095,side*.576)
    const arm=new Shapes(),outer=new Shapes()
    arm.stem([[.02,0,0],[.001,.04,.22*side],[.019,.085,.49*side],[.051,.097,.652*side]],[[.189,.056],[.18,.059],[.171,.048],[.117,.034]],white,10)
    for(let n=0;n<7;n++){
      const k=n/6
      arm.stem([[.048,.066*k,.48*k*side],[-.247,.066*k-.014,(.095+.51*k)*side],[-.341+.061*k,.09*k-.044,(.145+.49*k)*side]],[[.074,.042],[.076,.029],.009],[white,n%3?white:0xd3e3e9,shade],7)
    }
    for(let n=0;n<8;n++){
      const k=n/7
      const end=vec(-.315+.28*k,.011-.066*k,(.122+.53*k)*side)
      outer.stem([[.017,0,0],[-.03+.09*k,.018,(.096+.16*k)*side],end.clone().multiplyScalar(.93),end],[[.098,.028],[.076,.037],[.035,.017],.003],[white,n%2?0xe6eff2:white,n%3?0xfff9e7:0xd5e6e8,shade],8)
    }
    arm.finish(shoulder,{name:'白鹭 · 次级飞羽',reflect:false,cast:false})
    outer.finish(wrist,{name:'白鹭 · 初级飞羽',reflect:false,cast:false})
    parts.push({shoulder,wrist,side})
  }
  breast.finish(root,{name:'白鹭 · 滑翔',reflect:false,cast:false})
  return t=>{
    const a=t*tau/10,b=a+.77*i
    const arc=a+.53*i+1.37
    root.position.set(5.63+1.31*i+1.56*cos(arc),3.82-i*.52+.111*sin(2*b)+.073*sin(4*b),-9.034-.78*i+.84*sin(arc))
    root.rotation.order='YZX'
    root.rotation.y=-Math.atan2(.84*cos(arc),-1.56*sin(arc))
    const draft=windAt(root.position.x,root.position.z,root.position.y,a)
    const effort=Math.max(0,.37+.63*sin(2*b))**1.52*(1-.38*draft)
    root.position.y+=.168*draft
    root.position.x+=.103*draft
    root.position.z+=.059*draft
    const stroke=(i?12:10)*b+.43*sin(2*b)
    const bank=.096+.272*cos(arc)**4
    root.rotation.z=.065*cos(b*2)+.062*cos(4*b)-.024*effort*sin(stroke)
    root.rotation.x=-bank+.054*sin(b)
    root.position.y-=.047*effort*cos(stroke-.31)
    for(const {shoulder,wrist,side} of parts){
      const lift=cos(stroke-.073*side)
      const recovery=.5+.5*sin(stroke+.45)
      shoulder.rotation.x=-side*(.178+.058*sin(b*2)+.78*effort*lift+.087*bank*side)
      shoulder.rotation.y=side*(.058-.103*recovery*effort)
      wrist.rotation.x=-side*(-.107+.43*effort*cos(stroke-1.23)-.26*effort*recovery)
      wrist.rotation.y=side*(-.041-.24*recovery*effort)
      wrist.rotation.z=-.137*effort*sin(stroke-.36)
    }
  }
}
function pollen(scene){
  seedShapes(10037)
  const points=[],phase=[]
  for(let i=0;i<245;i++){
    const x=rand()*19.4-9.7,z=rand()*12.1-10.47
    const base=ground(x,z)
    if(base<.06)continue
    points.push(x,base+.26+rand()**2*1.81,z*Z_SCALE)
    phase.push(rand()*tau)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('phase',new T.Float32BufferAttribute(phase,1))
  const obj=new T.Points(geo,new T.ShaderMaterial({
    uniforms:{clockSec:uniforms.clockSec,screenHeight:{value:900}},
    transparent:true,depthWrite:false,
    vertexShader:`
    ${lakeWind}
    attribute float phase;
    uniform float clockSec,screenHeight;varying float opacity;
    void main(){
      float t=clockSec*.62831853;
      vec3 p=position;
      float gust=windAt(p.xz,p.y,t-.1);
      p.xz+=vec2(.867,.498)*(.63*gust+.14*sin(t+phase));
      p.z+=.11*cos(t+phase);
      p.y+=.18*gust+.148*cos(t*2.+phase);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      gl_PointSize=clamp(.023*screenHeight*projectionMatrix[1][1],1.2,12.);
      opacity=(.38+.35*gust)*pow(.5+.5*cos(2.*t+phase),2.);
    }`,
    fragmentShader:`varying float opacity;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      gl_FragColor=vec4(1.,.99,.768,(1.-smoothstep(.15,.82,dot(p,p)))*opacity);
    }`
  }))
  obj.name='风 · 柳絮';obj.renderOrder=9
  obj.onBeforeRender=(renderer)=>{obj.material.uniforms.screenHeight.value=renderer.domElement.height}
  scene.add(obj)
}
export function breeze(scene){
  const first=egret(scene,0),second=egret(scene,1)
  pollen(scene)
  return t=>{first(t);second(t)}
}
