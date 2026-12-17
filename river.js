import * as T from 'three'
import {travel} from './rhythm.js'
import {Shapes,rgb} from './craft.js'
import {rand,seedShapes,vec,tau,PI,cos,sin,Z_SCALE,clamp,ground} from './land.js'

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
  const mesh=body.finish(animal,{cast:false,reflect:false,lightness:1.36,flat:.018,name:'江豚 · 圆额与水平尾鳍'})
  const mat=mesh.material
  mat.vertexShader=mat.vertexShader.replace(/float gust=[\s\S]*?tint=color;/,`
    float bias=smoothstep(.0,1.48,-p.x);
    p.y+=bias*(.129*sin(3.*t+2.63*p.x+${little?'1.1':'0.'})+.044*sin(4.*t-1.81*p.x));
    p.z+=bias*.029*sin(2.*t+p.x*4.);
    tint=color;`)
  mat.fragmentShader=mat.fragmentShader.replace('vec3(.39,.89,.91)+vec3(.0,.093,.091)','vec3(.64,.92,1.)+vec3(.0,.049,.066)')
  animal.scale.setScalar(little?.65:1.066)
  return t=>{
    const {angle:a,speed}=travel(t,little?6.31:5.90,1.09,1.28)
    const b=a+(little?.47:0)
    animal.position.set((little?-4.76:-6.62)+.686*sin(a-.76)+.092*sin(b*3),
      (little?-1.226:-.771)+.139*sin(2*b)+.089*cos(b),4.14+(little?.234:0)+.107*cos(b))
    animal.rotation.z=.083*cos(2*b)-.037*sin(b)+.021*(1-speed)*sin(t*tau*.2)
    animal.rotation.y=.084*sin(b)+.041*cos(2*b)
  }
}

function shrimp(batch,x,z,s,dir){
  const y=ground(x,z)
  const p=(a,b,c)=>vec(x+a*s*dir,y+b*s,z+c*s*.68)
  const color=0xff9154
  for(let i=0;i<7;i++){
    const b=i/6,px=.116-.36*b,py=.131+.068*sin(b*PI)-.06*b
    const r=.081-.046*b
    batch.oval(p(px,py,0),[r*s,r*s*.83,r*s*.61],i%2?0xffb360:color,1)
    if(i<5)for(const j of [-1,1]){
      batch.stem([p(px,py,0),p(px+.027,.079,j*.05),p(px-.017,.019,j*.065)],[.012*s,.008*s,.002*s],0xf79447,4)
    }
  }
  batch.oval(p(.16,.151,0),[.1*s,.077*s,.06*s],0xf99952,2)
  for(const sign of [-1,1]){
    const a=p(.197,.183,.057*sign)
    batch.oval(a,[.019*s,.021*s,.018*s],0x222b39,1)
    batch.stem([p(.189,.166,.026*sign),p(.263,.234,.036*sign),p(.476,.319,.114*sign),p(.655,.292,.24*sign)],[.009*s,.007*s,.005*s,.002*s],0xffcb75,4)
    batch.oval(p(-.275,.069,.038*sign),[.082*s,.03*s,.038*s],color,1)
  }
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
    bubbles.oval([x,h,z],[s,s,s*.71],0xbbfafa,1,0,h)
  }
  bed.finish(lake,{name:'河床 · 卵石滩',reflect:false,cast:false,lightness:1.26,flat:.44})
  plants.finish(lake,{name:'浅汊 · 沉水茎叶',reflect:false,cast:false,lightness:1.45})
  const prawns=shrimps.finish(lake,{name:'淡水虾',reflect:false,cast:false,lightness:1.81})
  prawns.material.vertexShader=prawns.material.vertexShader.replace('tint=color;',`
    float move=max(0.,sin(2.*t+floor(p.x*.29)*2.54));
    p.x+=.096*move*move;
    p.y+=.034*move*move;
    tint=color;`)
  const b=bubbles.finish(lake,{name:'水草间的气泡',reflect:false,cast:false,lightness:1.5})
  b.frustumCulled=false
  b.material.vertexShader=b.material.vertexShader.replace(/float gust=[\s\S]*?tint=color;/,`
    float u=fract(bend+clockSec*.1);
    p.x+=.075*sin(t+position.x*2.+bend*9.);p.y+=u*1.68-1.91-bend;
    tint=color*(.28+.72*sin(u*3.14));`)

  return t=>{mother(t);calf(t)}
}
