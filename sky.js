import * as T from 'three'
import {put,vec,cos,sin,tau,uniforms} from './land.js'
import {travel} from './rhythm.js'
import {Shapes} from './craft.js'

// A painted morning wash behind the object. The camera can move independently.
export function morning(scene,lake){
  const sky=put(scene,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthWrite:false,depthTest:false,uniforms,
    vertexShader:`varying vec2 screen;
      void main(){screen=uv;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader:`
    varying vec2 screen;
    uniform float clockSec;
    uniform vec3 solar;
    uniform vec2 mirrorSize;
    float puff(vec2 p,float x,float y,float sx,float sy){
      vec2 q=(p-vec2(x,y))/vec2(sx,sy);
      return 1.-smoothstep(.91,1.12,dot(q,q));
    }
    float stratus(vec2 a){
      float v=puff(a,0.,.002,.170,.010);
      v=max(v,puff(a,-.065,.013,.056,.022));
      v=max(v,puff(a,-.025,.019,.042,.047));
      v=max(v,puff(a,.018,.013,.032,.029));
      v=max(v,puff(a,.059,.007,.032,.017));
      v=max(v,puff(a,.117,.0,.045,.005));
      v=max(v,puff(a,.151,-.017,.073,.003));
      v=max(v,puff(a,-.107,-.018,.029,.003));
      return v*smoothstep(-.020,.021,a.y+.016);
    }
    void main(){
      vec2 uv=screen;
      float t=clockSec*.62831853;
      float d=length((uv-vec2(.36,.32))*vec2(.85,.95));
      vec3 color=mix(vec3(.969,1.,.947),vec3(.69,.933,.975),smoothstep(.11,.93,d));
      color=mix(color,vec3(.50,.84,.951),.56*pow(uv.y,3.));
      color+=vec3(.07,.024,.0)*(1.-smoothstep(.0,.46,length(uv-vec2(.12,.78))));
      vec2 p=vec2(uv.x+.006*cos(t),uv.y);
      float cloud=.38*stratus((p-vec2(.82,.771))*vec2(.91,.72));
      cloud+=.30*stratus((p-vec2(.63,.841))*vec2(1.46,1.30));
      cloud+=.33*stratus((p-vec2(.12,.613))*vec2(.88,.87));
      cloud+=.28*stratus((p-vec2(.965,.607))*vec2(1.2,1.38));
      cloud+=.31*stratus((p-vec2(.348,.768))*vec2(.84,1.36));
      cloud+=.171*stratus((p-vec2(.486,.937))*vec2(1.41,2.37));
      cloud+=.28*stratus((p-vec2(.106,.864))*vec2(1.49,1.63));
      color=mix(color,vec3(1.),cloud);
      float daylight=1.-smoothstep(.0,.41,length((uv-vec2(.215,.945))*vec2(1.12,.91)));
      color=mix(color,vec3(1.,.997,.85),daylight*.53);
      // Horizontal parallax keeps the light above the far bank on orbit.
      vec3 sunDir=mat3(viewMatrix)*solar;
      float x=.50+.76*sunDir.x;
      vec2 sunP=(uv-vec2(x,.872))*vec2(mirrorSize.x/mirrorSize.y,1.);
      float vis=smoothstep(-.08,.49,-sunDir.z);
      float halo=exp(-length(sunP)*8.6)*vis;
      color=mix(color,vec3(1.,.961,.757),halo*.94);
      color=mix(color,vec3(1.,1.,.938),vis*(1.-smoothstep(.029,.033,length(sunP))));
      gl_FragColor=sRGBTransferEOTF(vec4(color,1.));
      #include <colorspace_fragment>
    }`
  }))
  sky.name='湖天 · 晨光';sky.frustumCulled=false;sky.renderOrder=-1000
  const shadow=put(lake,new T.PlaneGeometry(25.4,19.6),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
    void main(){
      vec2 d=max(abs(p)-vec2(9.55,6.97),vec2(0.));
      gl_FragColor=vec4(.125,.49,.53,.21*exp(-dot(d,d)*.92));
    }`
  }),.14,-3.37,-3.54)
  shadow.rotation.x=-Math.PI/2
  shadow.renderOrder=1
  shadow.name='洲影'
}

const blue=0x203753,slate=0x345b70,cream=0xfff6da
function swallow(scene,index,r,seed){
  const group=new T.Group()
  scene.add(group)
  group.name='燕 · '+(index+1)
  group.scale.setScalar(r)
  const trunk=new Shapes()
  trunk.oval([0,0,0],[.178,.063,.066],blue,2,0,0,.05,.1)
  trunk.oval([.006,-.027,0],[.147,.048,.062],cream,2,0,0,.01,.18)
  trunk.oval([.133,.034,0],[.068,.059,.062],blue,2,0,0,.01,.1)
  trunk.oval([.159,.008,0],[.044,.032,.053],0xff8148,1)
  trunk.stem([[.18,.027,0],[.25,.018,0]],[[.021,.025],.001],0x2b2634,5)
  const wings=[]
  for(const s of [-1,1]){
    trunk.oval([.162,.043,.052*s],[.012,.011,.006],0x041736,1)
    trunk.stem([[-.106,.002,.023*s],[-.19,-.006,.037*s],[-.372,.011,.131*s]],[[.024,.047],[.019,.04],.002],blue,6)
    const wing=new Shapes()
    // A tapered sickle wing, with primary feathers extending from the trailing edge.
    const v=[[.085,.004,.02],[.082,.034,.17],[.043,.042,.287],[-.162,.008,.516],[-.12,.007,.34],[-.11,.025,.18],[-.12,.002,.038],[-.01,.048,.208]]
    for(const [x,y,z] of v)wing.pt(vec(x,y,z*s),z>.3?blue:slate)
    for(let i=0;i<7;i++)wing.tri(7,i,(i+1)%7)
    for(let i=0;i<4;i++){
      const z=.166+i*.045
      wing.stem([[.01,.034,s*z],[-.124,.022,s*(z+.064)],[-.175,.005,s*(z+.106)]],[.02,.019,.002],i%2?blue:0x30455b,5)
    }
    wings.push(wing.finish(group,{name:'燕翼',cast:false,reflect:false,flat:.86}))
  }
  trunk.finish(group,{name:'燕 · 叉尾',reflect:false,cast:false})
  return t=>{
    const a=t*tau/10+seed, b=a+index*.71
    const dx=-2.89*sin(a),dz=1.26*cos(a)
    group.position.set(2.06+2.89*cos(a),4.90+index*.38+.20*cos(b*2)+.098*sin(a),-11.45+1.26*sin(a)-.21*index)
    group.rotation.order='YXZ'
    group.rotation.y=-Math.atan2(dz,dx)
    group.rotation.x=.15*sin(b*2)-.24-.42*(cos(a)**6)
    group.rotation.z=.05+.1*cos(b*2)
    const beat=Math.max(0,.32+.68*cos(3*b))**1.45
    const phase=(35+index*3)*a+1.6*sin(3*a)
    const flex=.152+.11*sin(3*a)+beat*.857*sin(phase)
    const fold=beat*(.16+.16*cos(phase-.68))
    group.position.y+=.027*beat*sin(phase-.66)
    wings[0].rotation.y=fold
    wings[1].rotation.y=-fold
    wings[0].rotation.z=wings[1].rotation.z=-.19*beat*cos(phase-.63)
    wings[0].rotation.x=flex
    wings[1].rotation.x=-flex
  }
}
function dragonfly(scene,x,z,y,seed,color){
  const body=new T.Group()
  scene.add(body)
  const head=new Shapes()
  head.stem([[-.135,0,0],[-.110,0,0],[.002,.007,0],[.045,.003,0]],[.007,.012,.014,.019],color,7)
  head.oval([.055,.008,0],[.025,.024,.022],color)
  for(let s of [-1,1])head.oval([.069,.012,s*.015],[.012,.013,.008],0x343d33)
  head.finish(body,{name:'蜻蜓',cast:false,lightness:1.34})
  const wings=[]
  for(let s of [-1,1]){
    const frag=new Shapes()
    frag.oval([.05,.0,.093*s],[.023,.004,.103],0xb5ffff,1,0,0,0,.1)
    frag.oval([-.007,.0,.085*s],[.022,.004,.093],0xfff4b7,1,0,0,0,.1)
    frag.oval([.053,-.001,s*.173],[.012,.004,.017],0x497876,0)
    // One translucent trailing exposure softens the fastest wingbeats.
    const wing=frag.finish(body,{name:'蜻蜓 · 薄翅',cast:false,reflect:false,lightness:1.6})
    wing.material.transparent=true;wing.material.depthWrite=false;wing.material.opacity=.74
    wing.material.fragmentShader=wing.material.fragmentShader.replace('gl_FragColor=vec4(c,1.);','gl_FragColor=vec4(c,.66);')
    wing.renderOrder=7
    wing.material.forceSinglePass=true
    const ghost=wing.clone()
    ghost.material=new T.ShaderMaterial({uniforms:wing.material.uniforms,
      vertexShader:wing.material.vertexShader,fragmentShader:wing.material.fragmentShader,
      transparent:true,side:T.DoubleSide,vertexColors:true,depthWrite:false})
    ghost.material.fragmentShader=ghost.material.fragmentShader.replace('vec4(c,.66)','vec4(c,.22)')
    ghost.material.forceSinglePass=true
    body.add(ghost)
    wings.push({wing,ghost,s})
  }
  return t=>{
    const {angle,speed}=travel(t,seed*3,1.73,.62)
    const a=angle+seed
    body.position.set(x+.37*cos(a)+.22*cos(2*a),y+.066*sin(4*a)+.032*cos(a*5),z+.33*sin(a))
    const angleOfTravel=-Math.atan2(.33*cos(a),-.37*sin(a)-.44*sin(2*a))
    body.rotation.y=angleOfTravel+.061*(1.-speed)*sin(2*t*tau*.1)
    body.rotation.z=-.097+.088*cos(3*a)+.04*sin(4*t*tau*.1+seed)
    body.position.y+=.014*cos(t*tau*.5+seed)*(1.-speed)
    const phase=t*tau*8.2+seed+.78*sin(3*a)
    for(const {wing,ghost,s} of wings){
      const amplitude=.282+.118*speed
      wing.rotation.x=s*(.172+amplitude*sin(phase))
      ghost.rotation.x=s*(.172+amplitude*sin(phase-.62))
      wing.rotation.z=ghost.rotation.z=.16*cos(phase)
    }
  }
}
export function insectsAndBirds(scene){
  const agents=[swallow(scene,0,1.01,.82),swallow(scene,1,.77,1.36),swallow(scene,2,.62,2.00),
    dragonfly(scene,-2.97,.01,.35,.34,0xf36531),dragonfly(scene,-1.35,3.84,.26,1.7,0x188595)]
  return t=>{for(const update of agents)update(t)}
}
