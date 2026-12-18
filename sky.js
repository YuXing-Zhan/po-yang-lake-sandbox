import {windAt} from './wind.js'
import * as T from 'three'
import {put,vec,cos,sin,tau,uniforms} from './land.js'
import {travel,step} from './rhythm.js'
import {Shapes} from './craft.js'

// A painted morning wash behind the object. The camera can move independently.
export function morning(scene,lake){
  const sky=put(scene,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthWrite:false,depthTest:false,uniforms,
    vertexShader:`
      varying vec2 screen,sunPlane;
      uniform vec3 sunDisc;
      void main(){
        screen=uv;
        // Fix the solar disc on the ray through the west bank, using the
        // same world direction as the shadow map. Its halo moves with it.
        vec4 projected=projectionMatrix*viewMatrix*vec4(sunDisc,1.);
        vec2 scale=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
        sunPlane=(position.xy-projected.xy/projected.w)/scale;
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
    varying vec2 screen,sunPlane;
    uniform vec3 solar;
    uniform vec2 mirrorSize;
    uniform vec2 cloudShift;
    // The scalloped upper edge of each cumulus is made from arcs of different
    // radii. Long, flat, broken bases keep the clouds light above the island.
    float arc(float x,float a,float r){
      float d=(x-a)/r;
      return sqrt(max(.0,1.-d*d))*r;
    }
    vec3 cloudBank(vec3 sky,vec2 p,vec2 axis,vec2 size,float strength,float seed){
      vec2 q=(p-axis)/size;
      if(abs(q.x)>1.26||q.y>1.5||q.y<-.35)return sky;
      float x=q.x;
      float g=.56*sin(x*11.+seed)+.33*cos(24.2*x+seed)+.19*cos(55.*x);
      float c=max(.19*arc(x,-.13,.91),.61*arc(x,-.47,.34));
      c=max(c,1.82*arc(x,-.18,.41));
      c=max(c,2.36*arc(x,.137,.454));
      c=max(c,1.57*arc(x,.498,.282));
      c=max(c,.68*arc(x,.688,.283));
      c=max(c,.39*arc(x,-.79,.245));
      c+=.042*g+.053*sin(7.*x+seed);
      float h=q.y+.018*g-.027*sin(2.*x+seed);
      float base=-.075-.078*arc(x,.17,.82)+.014*cos(15.*x);
      float b=smoothstep(base-.076,base+.128,h)*(1.-smoothstep(c-.114,c+.068,h));
      b*=1.-smoothstep(.69,1.02,abs(x));
      float edge=smoothstep(c-.16,c-.025,h);
      float fold=max(1.38*arc(x,.34,.38),1.44*arc(x,-.34,.24))+.09*g;
      float light=smoothstep(fold-.068,fold+.238,h);
      vec3 milk=mix(vec3(.707,.844,.937),vec3(.985,.999,.994),.26+.58*light+.13*h);
      milk=mix(milk,vec3(.987,1.,.998),edge*.84);
      float tail=(1.-smoothstep(.0,.038,abs(q.y+.198+.02*g)))*arc(x,.22,.79);
      tail+=.47*(1.-smoothstep(.0,.024,abs(q.y+.294)))*arc(x,-.21,.72);
      return mix(sky,milk,strength*.62*min(1.,b+.49*tail));
    }
    void main(){
      vec2 uv=screen;
      vec3 sunDir=mat3(viewMatrix)*solar;
      float aspect=mirrorSize.x/mirrorSize.y;
      float r=length(sunPlane)/16.76;
      vec3 color=mix(vec3(.855,.964,.925),vec3(.709,.917,.967),smoothstep(.06,.70,uv.y));
      color=mix(color,vec3(.317,.634,.884),smoothstep(.61,1.09,uv.y));
      color=mix(color,vec3(.645,.837,.855),.48*smoothstep(.43,.76,length(uv-vec2(.53,.64))));
      color=mix(color,vec3(.946,.987,.93),.59*exp(-6.41*r*r));
      vec2 p=vec2((uv.x-.5)*aspect+.5+.032*sunDir.x+.016*cloudShift.x,uv.y);
      color=cloudBank(color,p,vec2(1.15,.654),vec2(.472,.137),.89,1.1);
      color=cloudBank(color,p,vec2(1.5,.89),vec2(.31,.108),.84,9.1);
      color=cloudBank(color,p,vec2(.588,.858),vec2(.297,.058),.72,4.2);
      color=cloudBank(color,p,vec2(-.32,.66),vec2(.399,.139),.81,3.5);
      color=cloudBank(color,p,vec2(.092,.771),vec2(.327,.053),.72,6.5);
      p.x+=.021*cloudShift.y;
      color=cloudBank(color,p,vec2(.89,.95),vec2(.272,.023),.36,9.1);
      color=cloudBank(color,p,vec2(.18,.942),vec2(.274,.032),.45,3.6);
      color=cloudBank(color,p,vec2(.94,.602),vec2(.557,.029),.51,2.5);
      color=cloudBank(color,p,vec2(-.12,.543),vec2(.59,.057),.57,.4);
      float halo=.648*exp(-r*8.34)+.191*exp(-r*r*169.);
      color=mix(color,vec3(.974,.999,.909),min(1.,halo));
      color=mix(color,vec3(.945,.991,.971),.282*exp(-max(.0,r-.034)*25.2));
      color=mix(color,vec3(1.,1.,.99),1.-smoothstep(.033,.0355,r));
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
function dragonfly(scene,x,z,y,seed,color,index){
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
  // An abdomen tip brushes the lake during a short hover. Store the impact
  // in world coordinates so that its ring stays behind as the insect leaves.
  const when=index?6.51:1.34
  const strike=travel(when,seed*3,1.73,.62).angle+seed
  const aim=-Math.atan2(.33*cos(strike),-.37*sin(strike)-.44*sin(2*strike))
  const hx=x+.37*cos(strike)+.22*cos(2*strike),hz=z+.33*sin(strike)
  const mark=uniforms.dipMarks.value[index+2]
  mark.set(hx-.115*cos(aim),hz+.115*sin(aim),10,.463)
  return t=>{
    const {angle,speed}=travel(t,seed*3,1.73,.62)
    const a=angle+seed
    body.position.set(x+.37*cos(a)+.22*cos(2*a),y+.066*sin(4*a)+.032*cos(a*5),z+.33*sin(a))
    const angleOfTravel=-Math.atan2(.33*cos(a),-.37*sin(a)-.44*sin(2*a))
    body.rotation.y=angleOfTravel+.061*(1.-speed)*sin(2*t*tau*.1)
    body.rotation.z=-.097+.088*cos(3*a)+.04*sin(4*t*tau*.1+seed)
    body.position.y+=.014*cos(t*tau*.5+seed)*(1.-speed)
    const dip=step(t,when-.54,1.08).arch
    const gust=windAt(body.position.x,body.position.z,y,t*tau*.1)
    body.position.y+=(.021*gust)*(1-dip)
    body.position.y+=(.071-body.position.y)*dip
    body.position.x+=(hx-body.position.x)*dip
    body.position.z+=(hz-body.position.z)*dip
    body.rotation.z+=.64*dip
    body.rotation.y+=Math.sin(aim-body.rotation.y)*dip
    mark.z=(t-when+10)%10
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
    dragonfly(scene,-2.97,.01,.35,.34,0xf36531,0),dragonfly(scene,-1.35,3.84,.26,1.7,0x188595,1)]
  return t=>{for(const update of agents)update(t)}
}
