import {listen} from './marshEvents.js'
import * as T from 'three'
import {travel} from './rhythm.js'
import {Shapes,rgb} from './craft.js'
import {vec,Z_SCALE,rand,sin,cos,PI,tau,ground,clamp,abs,uniforms,smooth} from './land.js'

// Sculpt the two valves separately. Concentric bands follow the shell's curved surface.
function mussel(batch,x,z,s,a,tilt){
  const y=ground(x,z)-s*.028
  function place(u,h,v){
    const d=u*cos(tilt)-h*sin(tilt)
    return vec(x+(d*cos(a)-v*sin(a))*s,y+(u*sin(tilt)+h*cos(tilt))*s,z+(d*sin(a)+v*cos(a))*s)
  }
  for(const sign of [-1,1]){
    const n=24
    let previous
    for(let j=0;j<=13;j++){
      const r=j/13
      const first=batch.b.length
      const tone=rgb(j===13?0xffcd75:j%3===0?0x36262d:0xb18757)
      for(let k=0;k<n;k++){
        const b=k*tau/n,u=r*cos(b),h=r*sin(b)
        const p=place(.184*u+.03*(1-r),.13*h*(1-.24*u),sign*(.005+.069*Math.sqrt(1-r*r)))
        batch.pt(p,tone.clone().multiplyScalar(1+.21*h))
        if(j>0){
          const next=(k+1)%n
          batch.tri(previous+k,previous+next,first+k)
          batch.tri(previous+next,first+next,first+k)
        }
      }
      previous=first
    }
  }
}

function bed(root){
  const sand=new Shapes(),clams=new Shapes(),grass=new Shapes()
  const colors=[0x5a7269,0x225f61,0x937d52,0xac9f76,0xbda881,0xe4be76,0x675f53,0x3b5343]
  for(let i=0;i<400;i++){
    const x=rand()*9.76-4.9,z=rand()*3.42+.08,y=ground(x,z)
    if(y>-.22||sin(x*4+z)+sin(z*5+x)<-.55)continue
    const radius=.029+rand()**3*.121
    for(let j=0;j<4;j++){
      const w=radius/(1+.81*j)
      const dx=x+(rand()-.5)*.43,dz=z+rand()*.22
      if(abs(dx)>4.98-w||dz>3.63-w)continue
      sand.oval([dx,ground(dx,dz)-.008,dz],[w,.53*w,w*.89],colors[Math.floor(rand()*colors.length)],j===0&&w>.07?1:0,.21,0,rand()*.46-.23,.27)
    }
  }
  function ribbons(x,z,size,num){
    const y=ground(x,z)
    const c0=rgb(0x043e46)
    for(let i=0;i<num;i++){
      const angle=i*2.4+rand(),a=sin(angle),b=cos(angle),h=size*(.51+rand()*.49),w=(.019+rand()*.024)*size
      const tip=rgb(0x0e987e).lerp(rgb(0xc2ea63),rand()**2)
      const start=grass.b.length
      for(let j=0;j<=6;j++){
        const f=j/6
        const center=vec(x+.31*a*f*h+.061*f*f*h+.07*sin(f*6+angle)*h*f,y-.01+h*f,z+.279*b*h*f+.031*sin(f*6)*h)
        const half=vec(cos(angle+f*3),0,sin(angle+f*3)).multiplyScalar(w*(j===6?.022:1-.4*f))
        const tone=c0.clone().lerp(tip,f*f)
        for(const s of [-1,1])grass.pt(center.clone().addScaledVector(half,s),tone,.65*f*f*h)
        if(j){
          const k=start+j*2
          grass.i.push(k-2,k-1,k,k-1,k+1,k)
        }
      }
    }
  }
  for(const args of [[-2.91,3.24,.83,12],[-2.81,3.37,.55,9],[-2.43,3.39,.44,6],[-.89,3.09,.86,9],[-.74,3.18,.49,10],
    [-.51,3.22,.34,6],[.64,3.36,.47,8],[2.74,3.12,.87,11],[2.92,3.31,.61,8],[4.35,3.31,.8,10],[4.66,2.72,.74,7]])ribbons(...args)
  for(const x0 of [-9.76,-5.01,-4.58,5.24,5.78,9.61]){
    for(let i=0;i<8;i++){
      const x=x0+rand()*.45-.22,z=3.29+rand()*.18-.09
      const y=ground(x,z)
      if(y<-.5&&Math.abs(x)<9.82)ribbons(x,z,Math.min(.88,-y*.75),6)
    }
  }
  for(let i=0;i<132;i++){
    const x=8.21+rand()*1.64,z=-1.91+rand()*4.66,r=.03+rand()**3*.148
    sand.oval([x,ground(x,z)-.013,z],[r,.63*r,r*.72],colors[i%colors.length],1,.29)
  }
  for(let k=0;k<26;k++){
    const x=9.16+.423*sin(1.23*k),z=-1.86+4.34*rand()
    if(cos(z*4.13)>.15&&x>9.13)continue
    ribbons(x,z,.36+rand()*.63,6)
  }
  mussel(clams,9.71,.21,1.17,1.42,.34)
  mussel(clams,9.61,-.113,.90,-1.37,-.15)
  mussel(clams,.087,3.425,1.29,-.17,.27)
  mussel(clams,.478,3.47,.93,.3,-.37)
  for(const [x,z,r] of [[-.21,3.54,.146],[.22,3.59,.04],[.34,3.577,.041],[.69,3.44,.078],[.78,3.39,.09],[-.08,3.57,.037]]){
    sand.oval([x,ground(x,z),z],[r,r*.73,r*.83],0xb1a77e,1,.13)
  }
  sand.finish(root,{name:'湖底 · 卵石',reflect:false,cast:false,lightness:1.12,flat:.46})
  clams.finish(root,{name:'河蚬 · 同心生长纹',reflect:false,cast:false,lightness:1.49})
  grass.finish(root,{name:'湖底 · 带状叶',reflect:false,cast:false,lightness:1.29})
}
// The back of a crucian carp is much higher than that of a juvenile
// topmouth culter. The latter has a superior mouth and a silvery lateral band.
function swimmer(scene,deep,scale,jumps=false){
  const body=new Shapes()
  const fin=deep?0x99835a:0x90bab9
  const dorsal=deep?0x515a41:0x38677a,middle=deep?0xadb188:0x98c3c6
  const root=new T.Group()
  root.name=deep?'鲫 · 水草边':'翘嘴鲌 · 银鳞'
  scene.add(root);root.scale.setScalar(scale)
  const levels=deep?
    [[-.211,.0,.023,.014],[-.172,.002,.045,.026],[-.1,.014,.077,.036],[-.018,.025,.106,.051],[.048,.022,.101,.046],[.108,.011,.073,.035],[.155,-.005,.041,.026],[.193,-.019,.013,.009],[.201,-.016,.003,.003]]:
    [[-.225,.0,.015,.011],[-.16,-.003,.029,.022],[-.076,-.005,.051,.029],[.012,-.006,.062,.033],[.111,.0,.051,.028],[.18,.008,.031,.02],[.213,.021,.011,.012],[.232,.033,.004,.006]]
  const n=16
  for(let j=0;j<levels.length;j++){
    const [x,y,h,w]=levels[j]
    for(let k=0;k<n;k++){
      const a=tau*(k+.5)/n
      const f=cos(a)
      const col=f>.66?dorsal:f>.24?middle:f>.07?0xd7e8e1:f>-.24?(deep?0xb7aa7b:0x86adc0):deep?0xf1ddb3:0xe4f0e6
      body.pt(vec(x,y+f*h,w*sin(a)),col)
      if(j){
        const m=j*n+k,l=j*n+(k+1)%n
        body.i.push(m-n,l-n,m,l-n,l,m)
      }
    }
  }
  // Fin rays and separated tail lobes, tapered along the caudal peduncle.
  function fan(points,col){
    const a=body.b.length
    for(let j=0;j<points.length;j++)body.pt(vec(...points[j]),rgb(col).multiplyScalar(j%2?.88:1.16))
    for(let k=1;k<points.length-1;k++)body.tri(a,a+k,a+k+1)
  }
  if(deep)fan([[.056,.086,0],[.031,.166,0],[.003,.158,0],[-.049,.148,0],[-.121,.102,0],[-.103,.055,0]],0x697653)
  else fan([[.007,.043,0],[-.062,.092,0],[-.065,.081,0],[-.113,.036,0]],0x649497)
  for(const side of [-1,1]){
    const x=deep?.125:.15,y=deep?.016:.021,z=deep?.035:.025
    body.oval([x,y,side*z],[.019,.019,.006],deep?0xd8a44d:0xdbeaca,1)
    body.oval([x+.002,y+.001,side*(z+.004)],[.012,.012,.005],0x1a343a,1)
    body.oval([x+.005,y+.005,side*(z+.009)],[.004,.004,.002],0xffffff,0)
    const tint=deep?0x957e53:0x75969c
    if(deep)body.stem([[.199,-.018,side*.007],[.181,-.019,side*.016],[.16,-.017,side*.025]],[.003,.003,.002],0x5e5339,4)
    else body.stem([[.227,.03,side*.008],[.205,.014,side*.013],[.176,.005,side*.021]],[.002,.003,.002],0x354a4d,4)
    const gw=(deep?.046:.032)*side
    body.stem([[.081,deep?.063:.036,gw*.73],[.063,0,gw],[.078,deep?-.051:-.038,gw*.71]],[.002,.003,.001],tint,4)
    const stride=deep?.028:.034
    for(let i=0;i<8;i++){
      const u=.032-stride*i*.71
      const v=(deep?.052:.034)-.013*(i/8)**2
      body.oval([u,.012+.007*cos(i*.64),side*v],[.008,.003,.0015],deep?0xe1ce8b:0xe5faf1,0)
    }
    fan([[.061,-.014,gw],[-.008,-.047,side*.076],[-.038,-.042,side*.07],[-.023,-.013,side*.043]],fin)
    fan([[-.02,deep?-.064:-.046,.012*side],[-.074,deep?-.098:-.073,.032*side],[-.06,deep?-.051:-.028,.007*side]],fin)
    const v=deep?.086:.072
    fan([[-.194,0,0],[-.228,.022*side,.001],[-.31,v*side,0],[-.298,.051*side,.002],[-.276,.018*side,.0],[-.268,0,0]],fin)
    body.stem([[-.206,0,0],[-.256,.036*side,0],[-.306,v*side,0]],[.008,.005,.0015],fin,4)
  }
  const fish=body.finish(root,{name:root.name,reflect:jumps,cast:jumps,lightness:deep?1.36:1.28,flat:.078})
  const swim=new T.Vector2()
  fish.material.uniforms.swim={value:swim}
  fish.material.vertexShader='uniform vec2 swim;\n'+fish.material.vertexShader.replace(/float gust=[\s\S]*?tint=color;/,`
    float wave=swim.x+7.43*p.x;
    float along=clamp((.093-p.x)*2.47,0.,1.);
    float drift=sin(wave)*swim.y;
    p.z+=drift*along*along;
    p.x+=abs(drift)*.23*along*along;
    p.y+=.004*sin(wave-.62)*along;
    tint=color*(1.+.087*cos(2.*wave)*abs(normal.z));
  `)
  // A travelling silver flash follows the turn of the lateral scales.
  if(!deep)fish.material.fragmentShader=fish.material.fragmentShader.replace('vec3 c=value*tint*brightness;',`
    vec3 c=value*tint*brightness;
    float glint=pow(max(.0,dot(reflect(-solar,n),eye)),16.);
    float flank=smoothstep(.16,.64,tint.g)*smoothstep(.11,.91,ndv);
    c+=flank*(.071+glint*.51)*vec3(.84,1.,.968)*(.45+.55*s);
    c+=vec3(.058,.075,.056)*flank*smoothstep(-.05,.104,world.y);
  `)
  root.rotation.order='YZX'
  return {root,swim}
}

function fish(scene,school,offset,dy,sz,speed,phase){
  const deep=school===2||school===3&&sz>1.18
  const {root,swim}=swimmer(scene,deep,sz)
  const sense=listen(school===3?3.39:2.87,.034+.081*sz+.037*sin(phase),1.17+.161*sz)
  return t=>{
    const clock=travel(t,school*1.8+.22*phase,.87+.17*sz,.91)
    const v=clock.angle
    const a=v*speed+phase+.19*sin(2*v+phase)
    const rx=school?1.18:1.08
    const x=(school===2?6.87:school?2.41:-1.23)+offset+rx*cos(a)
    const z=3.079+.273*sin(a)
    const cruise=dy+.035*sin(3*a)+.044*sin(2*v+phase)
    const clearance=Math.max(ground(x-.15,z),ground(x,z),ground(x+.15,z))+.165*sz+.041
    const y=(cruise+clearance+Math.sqrt((cruise-clearance)**2+.006))*.5
    const beat=(deep?10:14)*v+phase+.72*sin(v*4)+t*tau*.3
    const sx=school===3?9.032+.398*sin(a):x
    const szWorld=school===3?.98+1.69*cos(a)+offset:Z_SCALE*z
    const yaw=school===3?Math.atan2(1.69*sin(a),.398*cos(a)):-Math.atan2(.273*Z_SCALE*cos(a),-rx*sin(a))
    const cue=sense(sx,szWorld,yaw)
    const startle=cue.alert
    const intensity=clock.speed*(deep?.062:.081)+.012+.083*startle
    swim.set(beat+2.43*startle,intensity)
    const wag=.36*intensity*sin(beat)
    // Break the school briefly, with the bed limiting the depth of the dive.
    const px=sx-.246*cue.dx,pz=szWorld-.203*cue.dz
    const base=school===3?dy+.085*cos(2*a):y
    let height=base
    if(startle>.0001){
      const floor=ground(px,pz/Z_SCALE)+.108*sz
      height=base-Math.max(0,Math.min(base-floor,(.176+.046*sz)*startle))
    }
    root.position.set(px,height,pz)
    root.rotation.y=yaw+wag-.41*cue.turn
    root.rotation.z=.048*cos(3*a)+.056*cos(2*v+phase)-.142*startle
    root.rotation.x=.11*cos(a+.35)+.039*cos(beat)
  }
}

// Each jump is the middle of a continuous swimming path. The ballistic
// portion connects to a decelerating dive with matching first derivatives.
function leap(scene,index,cx,cz,heading,peak,radius,duration){
  const {root,swim}=swimmer(scene,false,index?1.014:1.097,true)
  root.name='翘嘴鲌 · 破水'
  const half=duration*.5,g=9.8,depth=.324,brake=3*depth/(g*half)
  const path=d=>{
    const time=d*tau*.1
    const forward=radius*sin(time)+.184*sin(2*time)+.062*sin(3*time)
    const side=(index?.38:-.344)*(1-cos(time))
    const x=cx+cos(heading)*forward-sin(heading)*side
    const z=cz+sin(heading)*forward+cos(heading)*side
    const u=Math.abs(d),f=clamp((u-half)/brake)
    const y=u<=half?.5*g*(half*half-d*d):-depth*(1-(1-f)**3)
    return vec(x,y,z)
  }
  const events=[-1,1].map((sign,index2)=>{
    const p=path(half*sign)
    const gain=sign===1?1:.58
    const effect=splash(scene,p,heading,gain)
    const uniform=uniforms.splashes.value[index*2+index2]
    return t=>{
      const age=(t-peak-half*sign+10)%10
      uniform.set(p.x,p.z,age,gain)
      effect(age)
    }
  })
  return t=>{
    const d=(t-peak+15)%10-5
    const velocity=path(d+.006).sub(path(d-.006))
    root.position.copy(path(d))
    root.rotation.y=-Math.atan2(velocity.z,velocity.x)
    root.rotation.z=Math.atan2(velocity.y,Math.hypot(velocity.x,velocity.z))
    const out=1-smooth((Math.abs(d)-.04)/half)
    root.rotation.x=sin(d*tau*.4)*.138+out*.24
    const beat=d*tau*2.8+1.13*sin(tau*.2*d)
    swim.set(beat,.047+.054*Math.exp(-((Math.abs(d)-half)**2)/.048)-.026*out)
    for(const event of events)event(t)
  }
}

function splash(scene,origin,heading,gain){
  const drops=new Shapes()
  for(let k=0;k<29;k++){
    const s=(.004+.014*(.5+.5*cos(k*4.08))**1.74)*gain
    drops.oval([0,0,0],[s,s*1.44,s],k%3===1?0xf9fff5:0x97e9e9,1,0,k+.5)
  }
  const spray=drops.finish(scene,{name:'跃水 · 水珠',cast:false,reflect:false,lightness:1.51})
  spray.position.copy(origin)
  const age={value:0}
  spray.material.uniforms.age=age
  spray.material.vertexShader='uniform float age;\n'+spray.material.vertexShader.replace(/float gust=[\s\S]*?tint=color;/,`
    float a=2.4*bend;
    float speed=.454+.864*(.5+.5*sin(18.2*bend));
    float v=(.675+1.319*(.5+.5*cos(bend*4.28)))*${gain.toFixed(2)};
    float elapsed=max(0.,age-.011*mod(bend,4.));
    float lift=v*elapsed-4.90*elapsed*elapsed;
    p*=smoothstep(.0,.023,lift);
    p.y*=.71+.39*abs(v-9.8*elapsed);
    p.xz+=elapsed*(speed*vec2(cos(a),sin(a))+.22*vec2(${cos(heading).toFixed(4)},${sin(heading).toFixed(4)}));
    p.y+=.007+max(0.,lift);
    tint=color;
  `)
  // A curved sheet expands along the entry vector. Low sectors break early,
  // leaving beads above a thin, bright, irregular water line.
  const ring=new Shapes(),n=64
  const aim=vec(cos(heading),0,sin(heading))
  const height=a=>(.031+.081*(.5+.5*cos(7*a))**2+.064*(.5+.5*cos(a*11+.6))**3)
    *(.72+.47*(.5+.5*cos(a-heading-.5)))*gain
  for(let i=0;i<=n;i++){
    const a=tau*i/n
    const h=height(a)
    const extent=.124+.071*(.5+.5*cos(a-heading))+.014*sin(5*a)
    const p=(r,y)=>vec(cos(a)*r,h*y,sin(a)*r)
    const x=ring.pt(p(extent*.63,-.25),0x3aacae)
    ring.pt(p(extent*.73,.39),0x65c8d3)
    ring.pt(p(extent*.98,.91),0xd9ffff)
    ring.pt(p(extent,1.),0xffffff)
    if(!i)continue
    ring.i.push(x-4,x,x-3,x,x+1,x-3)
    if(i%11===4||h<.037*gain)continue
    ring.i.push(x-3,x+1,x-2,x+1,x+2,x-2, x-2,x+2,x-1,x+2,x+3,x-1)
  }
  const lip=ring.finish(scene,{name:'跃水 · 水冠',cast:false,reflect:false,lightness:1.31})
  lip.position.copy(origin)
  lip.material.transparent=true;lip.material.depthWrite=false;lip.renderOrder=6
  lip.material.forceSinglePass=true
  lip.material.fragmentShader=lip.material.fragmentShader.replace('vec4(c,1.)','vec4(c,.19+.62*smoothstep(.26,.91,tint.r))')
  return t=>{
    age.value=t
    spray.visible=t<.46
    lip.visible=t<.276
    if(!lip.visible)return
    const f=t/.276,r=.31+f*1.19
    lip.scale.set(r,Math.max(.001,sin(PI*f)**1.07),r)
    lip.position.copy(origin).addScaledVector(aim,.064*f)
    lip.position.y=.006-.045*f*f*f
  }
}
export function basin(scene,lake){
  bed(lake)
  const fishSchool=[
    [0,-.36,-.509,.78,1,1.36],[0,-.06,-.676,1.06,1,1.05],[0,.21,-.46,.69,1,.84],
    [0,.64,-.538,.52,1,.75],[1,-.44,-.56,.85,1,4.85],[1,-.16,-.818,.68,1,5.14],
    [1,.12,-.6,1.14,1,5.47],[1,.55,-.809,.75,1,5.74],[1,.78,-.506,.61,1,5.94],
    [3,-.71,-.78,1.58,1,.5],[3,-.42,-1.12,1.03,1,.31],[3,.09,-.57,.91,1,6.13],[3,.34,-.89,.75,1,5.88],
    [3,.62,-.64,1.24,1,5.52],[3,.79,-.93,.94,1,5.24],[3,-.53,-.54,.82,1,3.91],[3,.23,-.96,1.23,1,3.42],
    [2,-.86,-.96,1.05,1,.44],[2,-.53,-.61,1.34,1,.21],[2,.04,-1.17,1.74,1,.06],[2,.46,-.68,1.12,1,6.14],[2,.95,-.88,.85,1,5.92],
    [0,-.47,-1.04,.57,1,4.84],[0,-.06,-1.14,.84,1,4.6],[0,.36,-.971,.71,1,4.42],[0,.72,-1.20,.89,1,4.22]
  ].map(args=>fish(scene,...args))
  const jumpers=[leap(scene,0,1.432,4.217,.14,2.58,1.741,.542),
    leap(scene,1,7.31,.29,1.167,7.22,1.76,.508)]
  return t=>{for(const jump of jumpers)jump(t);for(const update of fishSchool)update(t)}
}
