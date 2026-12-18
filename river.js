import * as T from 'three'
import {travel} from './rhythm.js'
import {Shapes,rgb} from './craft.js'
import {rand,seedShapes,vec,tau,PI,cos,sin,Z_SCALE,clamp,ground,surfaceAt} from './land.js'

// Smooth-backed Yangtze finless porpoises. The melon and lower jaw form one
// rounded profile, with paired flippers and a horizontal, flexible tail.
function porpoise(scene,little){
  const animal=new T.Group()
  animal.name=little?'江豚 · 幼体':'江豚 · 成体'
  scene.add(animal)
  const body=new Shapes()
  const levels=[
    [-1.42,.056,.047,.041],[-1.27,.048,.093,.054],[-1.04,.021,.134,.097],
    [-.762,.012,.194,.136],[-.39,.021,.256,.197],[-.084,.018,.302,.238],
    [.238,.004,.319,.252],[.51,.012,.299,.236],[.675,.017,.265,.208],
    [.783,.006,.219,.186],[.859,-.014,.162,.15],[.905,-.044,.103,.1],[.924,-.066,.032,.04],[.918,-.064,.004,.004]]
  const back=little?0x759cac:0x6f869d
  const side=little?0xb5cad1:0xabc3d5
  const n=26
  for(let j=0;j<levels.length;j++){
    const [x,y,h,w]=levels[j]
    for(let k=0;k<n;k++){
      const a=k*tau/n
      const light=cos(a)
      const c=rgb(back).lerp(rgb(side),clamp((.55-light)*1.37))
      c.lerp(rgb(0xfff3dc),clamp((-light-.204)*3.13)*.79)
      body.pt(vec(x,y+h*cos(a),w*sin(a)),c)
      if(j){
        const u=j*n+k,v=j*n+(k+1)%n
        body.i.push(u-n,v-n,u,v-n,v,u)
      }
    }
  }
  body.oval([.439,.307,0],[.065,.011,.038],0x364b59,2)
  for(const s of [-1,1]){
    body.oval([.643,-.021,.216*s],[.044,.044,.016],0x1b2d3b,2)
    body.oval([.658,-.004,.23*s],[.013,.013,.006],0xffffff,1)
    body.stem([[.712,-.098,.189*s],[.786,-.117,.153*s],[.86,-.115,.111*s],[.921,-.093,.019*s]],[.009,.011,.009,.005],0x425463,7)
    // Pectoral fins and tail flukes are attached at their roots.
    body.stem([[.28,-.108,.202*s],[.172,-.197,.294*s],[.031,-.269,.36*s],[-.142,-.316,.40*s]],[[.101,.053],[.112,.046],[.082,.032],[.012,.008]],back,11)
    body.stem([[-1.325,.061,.009*s],[-1.354,.066,.136*s],[-1.447,.097,.274*s],[-1.539,.104,.375*s],[-1.624,.108,.437*s]],[[.113,.044],[.131,.042],[.102,.031],[.054,.022],[.008,.005]],back,11)
  }
  const mesh=body.finish(animal,{cast:false,reflect:false,lightness:1.24,flat:.022,name:'江豚 · 圆额与水平尾鳍'})
  mesh.material.fragmentShader=mesh.material.fragmentShader.replace('vec3(.39,.89,.91)+vec3(.0,.093,.091)','vec3(.66,.916,1.)+vec3(.0,.036,.053)')
  // The head and flukes follow different points on one closed 3-D path.
  // A moving frame along the spine keeps the horizontal flukes attached even
  // when the adult rounds a bend. The calf uses the same trail with a lead.
  const route=new T.CatmullRomCurve3([
    [-6.87,-.96,4.418],[-5.86,-.88,4.461],[-4.887,-.784,4.42],[-4.14,-.729,4.22],
    [-3.959,-.659,3.804],[-4.222,-.556,3.634],[-5.31,-.49,3.513],
    [-6.68,-.455,3.408],[-7.61,-.46,3.53],[-8.023,-.608,3.718],
    [-8.071,-.891,4.034],[-7.693,-1.016,4.37]
  ].map(p=>vec(...p)),true,'centripetal')
  const length=route.getLength()
  const scale=little?.562:.851
  const {position,normal}=mesh.geometry.attributes
  const bind=position.array.slice(),normals=normal.array.slice()
  const intervals=42,span=2.72
  const frames=Array.from({length:intervals+1},()=>({p:vec(),up:vec(),lat:vec(),dir:vec()}))
  const sample=(q,result)=>route.getPointAt((q+3)%1,result)
  const next=vec(),prev=vec()
  const influence=new Float32Array(position.count)
  for(let i=0;i<position.count;i++)influence[i]=clamp((bind[i*3]+1.71)/span)*intervals
  position.setUsage(T.DynamicDrawUsage)
  normal.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  const p=vec(),transformed=vec(),sideAxis=vec(),up=vec()
  return t=>{
    const {angle,speed}=travel(t,0,.74,1.07)
    const a=t*tau*.1
    const lead=little?.227+.009*cos(a*2):0
    const q=angle/tau+lead
    sample(q,animal.position)
    animal.position.y+=little?-.36:0
    const phase=angle*(little?8:6)+a*2+(little?.94:0)
    const swing=.054+.088*speed
    for(let k=0;k<=intervals;k++){
      const local=k/intervals*span-1.71
      const f=frames[k],u=q+local*scale/length
      sample(u,f.p)
      f.p.y+=little?-.36:0
      f.p.sub(animal.position)
      const t=clamp(-local/1.46)
      const beat=phase+local*3.15
      const strength=t*t*(3-2*t)
      f.p.y+=scale*(swing*strength*sin(beat)+.014*cos(phase+local))
      f.dir.subVectors(sample(u+.003,next),sample(u-.003,prev)).normalize()
      f.dir.y+=swing*strength*cos(beat)*2.19
      f.dir.normalize()
      f.lat.set(-f.dir.z,0,f.dir.x).normalize()
      f.lat.applyAxisAngle(f.dir,.096*cos(a*2+local*.4)+.058*sin(phase))
      f.up.crossVectors(f.lat,f.dir).normalize()
    }
    for(let i=0;i<position.count;i++){
      const s=influence[i],j=Math.min(intervals-1,Math.floor(s))
      const f=frames[j],g=frames[j+1],v=s-j,index=i*3
      const y=bind[index+1],z=bind[index+2]
      up.lerpVectors(f.up,g.up,v);sideAxis.lerpVectors(f.lat,g.lat,v)
      const flap=bind[index]>.0&&Math.abs(z)>.226?.037*sin(phase+z):0
      p.lerpVectors(f.p,g.p,v).addScaledVector(sideAxis,z*scale).addScaledVector(up,(y+flap)*scale)
      position.setXYZ(i,p.x,p.y,p.z)
      transformed.lerpVectors(f.dir,g.dir,v).multiplyScalar(normals[index])
        .addScaledVector(up,normals[index+1]).addScaledVector(sideAxis,normals[index+2]).normalize()
      normal.setXYZ(i,transformed.x,transformed.y,transformed.z)
    }
    position.needsUpdate=normal.needsUpdate=true
  }
}
function shrimp(batch,x,z,s,dir){
  const y=surfaceAt(x,z)
  const p=(a,b,c)=>vec(x+a*s*dir,y+b*s+.017,z+c*s*.68)
  const color=0xb5c9ae,first=batch.b.length
  for(let i=0;i<7;i++){
    const b=i/6,px=.116-.36*b,py=.131+.068*sin(b*PI)-.06*b
    const r=.081-.046*b
    batch.oval(p(px,py,0),[r*s,r*s*.83,r*s*.61],i%2?0x829981:color,1)
    if(i<5)for(const j of [-1,1]){
      batch.stem([p(px,py,0),p(px+.027,.079,j*.05),p(px-.017,.019,j*.065)],[.012*s,.008*s,.002*s],0xb3b587,4)
    }
  }
  batch.oval(p(.16,.151,0),[.1*s,.077*s,.06*s],0xd2cf9b,2)
  for(const sign of [-1,1]){
    const a=p(.197,.183,.057*sign)
    batch.oval(a,[.019*s,.021*s,.018*s],0x222b39,1)
    batch.stem([p(.189,.166,.026*sign),p(.263,.234,.036*sign),p(.476,.319,.114*sign),p(.655,.292,.24*sign)],[.009*s,.007*s,.005*s,.002*s],0xc4d7ab,4)
    batch.oval(p(-.275,.069,.038*sign),[.082*s,.03*s,.038*s],color,1)
    batch.stem([p(.143,.18,.024*sign),p(.221,.191,.024*sign),p(.329,.216,.011*sign)],[.015*s,.011*s,.001*s],0x9eaa85,5)
    batch.stem([p(.135,.108,.044*sign),p(.243,.099,.091*sign),p(.324,.051,.132*sign)],[.009*s,.006*s,.002*s],0xb9c6aa,4)
  }
  for(let i=first;i<batch.b.length;i++)batch.b[i]=x
}

export function river(scene,lake){
  const mother=porpoise(scene,false),calf=porpoise(scene,true)
  const bed=new Shapes(),plants=new Shapes(),shrimps=new Shapes(),bubbles=new Shapes()
  seedShapes(56912)
  for(let i=0;i<290;i++){
    const x=rand()*19.76-9.88,z=2.72+rand()*.81
    const y=ground(x,z)
    const h=.043+rand()**3*.124
    if(Math.abs(x)+h>9.98||h*.73+z>3.65)continue
    const shade=[0x547360,0x769273,0x987b57,0xb29e71,0x62776b,0x9c985e][i%6]
    bed.oval([x,y-.01,z],[h,h*.63,h*.72],shade,h>.087?1:0,.26,0,rand()*.45-.22)
  }
  for(const [x,z,size] of [[-9.49,3.26,1.4],[-8.83,3.38,.91],[-7.82,2.94,.62],[-6.9,3.29,.39],[-5.63,3.03,.51],
    [-3.43,2.94,.82],[-2.71,3.29,1.01],[-1.22,3.03,.89],[.87,3.33,.71],[2.91,3.04,.95],
    [4.32,2.95,1.22],[5.75,3.36,.57],[7.89,3.08,.94],[8.98,3.14,1.18],[9.32,3.23,1.41]]){
    for(let i=0;i<6;i++){
      const h=size*(.55+rand()*.57),xx=x+(rand()-.5)*.55,zz=z+rand()*.189-.09
      const phase=rand()*tau,y=ground(xx,zz)
      const pt=t=>vec(xx+.095*sin(t*5+phase)*t,y-.03+h*t,zz+.07*cos(t*4+phase)*t)
      const f=[0,.25,.5,.75,1]
      plants.stem(f.map(pt),[.016,.014,.012,.009,.005],0x33804d,4,f.map(t=>t*h*.6))
      for(let j=0;j<10;j++){
        const t=(j+1)*.095
        const tip=pt(t).add(vec((j%2?1:-1)*(.067+rand()*.086)*size,.145*size,.06*sin(phase+j)))
        const c=rgb(0x126850).lerp(rgb(i%2?0x99cf4d:0x42d29b),t)
        plants.leaf(pt(t),tip,.043*size,j,c,t*h*.63,t*h*.69,.024)
      }
    }
  }
  for(const [x,z,s,d] of [[-8.19,3.48,1.03,1],[-5.89,3.44,.85,-1],[-1.69,3.43,1.07,1],[1.59,3.48,.88,1],[6.17,3.41,1.24,-1],[6.96,3.37,.77,-1]])shrimp(shrimps,x,z,s,d)
  for(let i=0;i<43;i++){
    const x=[-8.85,-3.09,-.92,3.85,6.92,9.23][i%6]+.23*sin(i)
    const z=3.27+rand()*.25
    const h=rand(),s=.013+rand()*.023
    bubbles.oval([x,h,z],[s,s,s*.71],0xbbfafa,2,0,h)
  }
  bed.finish(lake,{name:'河床 · 卵石滩',reflect:false,cast:false,lightness:1.26,flat:.44})
  plants.finish(lake,{name:'浅汊 · 沉水茎叶',reflect:false,cast:false,lightness:1.45})
  const prawns=shrimps.finish(lake,{name:'秀丽白虾 · 额剑与长须',reflect:false,cast:false,lightness:1.21})
  prawns.material.vertexShader=prawns.material.vertexShader.replace(/float gust=[\s\S]*?tint=color;/,`
    float phase=t+bend*2.63;
    float move=pow(max(0.,cos(phase)),9.);
    float u=abs(p.x-bend);
    p.z+=.032*move+sin(4.*phase-3.*p.x)*.061*smoothstep(.21,.68,u);
    p.x+=.063*move;
    p.y+=.058*move+smoothstep(.22,.61,u)*.039*sin(5.*phase+u*2.);
    tint=color;`)
  const b=bubbles.finish(lake,{name:'水草间的气泡',reflect:false,cast:false,lightness:1.5})
  b.frustumCulled=false
  b.material.vertexShader=b.material.vertexShader.replace(/float gust=[\s\S]*?tint=color;/,`
    float u=fract(bend+clockSec*.1*(1.+step(.69,bend)));
    float size=smoothstep(.0,.108,u)*(1.-smoothstep(.94,1.,u));
    p.x+=.071*sin(t+position.x*2.+bend*9.)+.026*cos(3.*t+bend*4.);
    p.y=(p.y-bend)*size+u*1.917-1.94;
    tint=color*size;`)
  b.material.transparent=true
  b.material.depthWrite=false
  b.material.side=T.FrontSide
  b.renderOrder=2
  b.material.fragmentShader=b.material.fragmentShader.replace('gl_FragColor=vec4(c,1.);',`
    float sparkle=pow(max(.0,dot(n,normalize(eye+solar))),13.);
    float film=.074+.66*rim+.67*sparkle;
    c=mix(vec3(.062,.715,.782),vec3(1.,1.,.886),.93*sparkle+.17*rim);
    gl_FragColor=vec4(c,film*smoothstep(.0,.39,tint.g));`)

  return t=>{mother(t);calf(t)}
}
