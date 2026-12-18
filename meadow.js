import {Shapes,rgb} from './craft.js'
import {vec,rand,tau,PI,sin,cos,surfaceAt,clamp,smooth,waveGLSL} from './land.js'
import {portable} from './lights.js'

const up=vec(0,1,0)
const polar=(a,r=1,h=0)=>vec(cos(a)*r,h,sin(a)*r*.73)
const at=(p,d,t=1)=>p.clone().addScaledVector(d,t)
const offset=r=>(rand()-.5)*r
const foot=(x,z)=>vec(x,surfaceAt(x,z)-.017,z)
function petal(mesh,p,d,side,w,hue,weight,lift){
  const i=mesh.pt(p,hue,weight)
  const m=at(p,d,.64)
  const pt=(s,f)=>at(at(p,d,f),side,s*w)
  mesh.pt(pt(-1,.49),hue.clone().multiplyScalar(.83),weight)
  mesh.pt(pt(-.67,.91),hue,weight)
  mesh.pt(pt(0,.98),hue.clone().multiplyScalar(1.12),weight)
  mesh.pt(pt(.79,.92),hue,weight)
  mesh.pt(pt(1,.52),hue.clone().multiplyScalar(.91),weight)
  mesh.pt(at(m,up,lift),hue.clone().multiplyScalar(1.31),weight)
  for(let j=0;j<6;j++)mesh.tri(i+6,i+j,i+(j+1)%6)
}
function tuft(leaf,grain,x,z,h,straw,seedHead){
  const heading=rand()*tau
  const count=portable?9:14
  const root=foot(x,z)
  const cool=.43+.35*sin(2*x+.8*z)+.2*rand()
  const base=rgb(0x246c49).lerp(rgb(0x667c37),cool)
  const tip=rgb(0x49b874).lerp(rgb(0xacce43),cool)
  for(let k=0;k<count;k++){
    const a=heading+2.4*k+offset(.37),t=(k+.1)/count
    const age=Math.sqrt(t)
    const radius=(.038+.86*age)*h
    const len=(1.11-.72*t+.23*rand())*h
    const sweep=offset(.57)
    const center=at(root,polar(a),.015+.013*rand())
    center.y=surfaceAt(center.x,center.z)-.018
    const width=h*(.027+.041*rand())
    const top=tip.clone().lerp(rgb(0xe4f482),rand()*.34)
    if(k>count*.76&&rand()<straw)top.lerp(rgb(0xe0a75a),.77)
    const start=leaf.b.length
    const N=portable?4:6
    for(let j=0;j<=N;j++){
      const u=j/N,f=u*u
      const p=at(center,polar(a+u*sweep),radius*(.22*u+.86*f))
      p.y+=len*u+.56*age*h*sin(u*PI*.97)
      p.x+=h*f*(.096+.092*cos(x*3+z))
      const c=base.clone().lerp(top,.075+.925*u**1.23)
      const d=polar(a+PI/2+sweep*u+.67*u*sin(4*a))
      const w=width*(.41+.66*sin(PI*(u*.94)))*(1-.97*f*f)
      const bend=f*h*(.67+.33*age)
      const rib=at(p,polar(a),-.39*w)
      rib.y+=w*.29
      leaf.pt(at(p,d,-w),c,bend)
      leaf.pt(rib,c.clone().multiplyScalar(1.34),bend)
      leaf.pt(at(p,d,w),c.clone().multiplyScalar(.72),bend)
      if(j){
        const n=start+j*3
        leaf.i.push(n-3,n-2,n,n-2,n+1,n,n-2,n-1,n+1,n-1,n+2,n+1)
      }
    }
  }
  if(!seedHead)return
  // Drooping mature basal leaves surround a slender, upright culm.
  for(let k=0;k<3;k++){
    const a=heading+2.36*k
    const reach=(.31+.29*rand())*h,H=h*(1.24+.47*rand())
    const point=t=>at(root,polar(a,reach*t*t,H*t))
    const sway=t=>H*t*t*.72
    const knots=[0,.45,.78,1]
    grain.stem(knots.map(point),[.006,.005,.004,.002],[0x3a7c39,0x98b932,0xbfca45,0xe7c651],4,knots.map(sway))
    for(let j=0;j<3;j++){
      const t=.741+.101*j
      const b=point(t),d=point(t+.146).add(polar(a+1.4*j,(j===2?.011:.084)*h,.038*h))
      const w=h*(j===2?.021:.032)
      const ts=[0,.24,.78,1]
      const shade=j===2?0xffe496:0xd3b63f
      grain.stem(ts.map(f=>b.clone().lerp(d,f)),[.002,w,w*.84,.001],
        [0xa69939,shade,shade,0xfceb8e],5,ts.map(f=>sway(t+.15*f)))
      if(j<2)grain.leaf(b,point(t+.16).add(polar(a+j,.24*h)),.013,a+.7,0xbac748,sway(t),sway(t+.16),.006)
    }
  }
}

function groundcover(mesh,x,z,size,bloom){
  const p=foot(x,z)
  for(let j=0;j<4;j++){
    const a=2.4*j+x,reach=(.49+.51*rand())*size
    const node=at(p,polar(a,reach,.018+(.63+.77*rand())*size))
    const flex=size*.77
    mesh.stem([p,node],[.004,.002],0x569642,3,[0,flex])
    const c=rgb(0x21885a).lerp(rgb(0xadd94f),rand()*.69)
    for(let k=0;k<3;k++){
      const b=a+tau*k/3
      const d=polar(b,size*.71,size*(.16+.26*rand()))
      petal(mesh,node,d,polar(b+PI*.5),size*.293,c,flex,.005)
    }
  }
  if(!bloom)return
  const w=size*.88,h=2.79*size
  const bud=at(p,polar(x+z,size*.38,h+.029))
  mesh.stem([p,bud],[.005,.002],0x679333,4,[0,w])
  const col=rgb(bloom===1?0xffd54a:bloom===2?0xc99cef:0xfff9e4)
  const r=size*(.36+.31*rand())
  for(let k=0;k<5;k++){
    const a=.6*x+tau*k/5
    const d=polar(a,r,r*(.17+.38*cos(a)))
    petal(mesh,bud,d,polar(a+1.57),r*.44,col,w,.003)
  }
  mesh.oval(at(bud,up,.006),[r*.296,r*.244,r*.238],bloom===1?0xe68e27:0xffd651,1,0,w)
}

function fern(batch,x,z,s){
  const root=foot(x,z)
  for(let k=0;k<7;k++){
    const a=2.4*k+z,r=(.58+.43*rand())*s,h=s*(1.12-.64*k/7)
    const pos=t=>at(root,polar(a,r*t**1.44,t*h+.338*s*sin(PI*t)))
    const w=t=>t*t*s*.49
    const f=[.0,.28,.53,.76,1]
    const tone=rgb(0x137651).lerp(rgb(0x8bc63f),rand()*.68)
    batch.stem(f.map(pos),[.009,.006,.005,.004,.002],tone,4,f.map(w))
    for(let j=0;j<9;j++)for(const sign of [-1,1]){
      const t=.14+.09*j+sign*.009
      const p=pos(t)
      const reach=(.16+.057*sin(t*PI))*(1-.69*t)*s
      const q=pos(t+.128).add(polar(a+sign*1.19,reach,.019))
      batch.leaf(p,q,s*(.042-.017*t),a,tone.clone().lerp(rgb(0xa4de45),.44*t),w(t),w(t+.105),.011)
    }
  }
  const d=polar(x*1.5)
  const f=Array.from({length:14},(_,j)=>j/13)
  const curled=t=>at(at(root,up,s*(1.09+.142*(1-.65*t)*sin(t*tau*1.34-1.57))),d,.14*s*(1-.72*t)*cos(t*tau*1.34-1.57))
  const h=curled(0)
  batch.stem([root,h,...f.slice(1).map(curled)],[.011,.009,...f.slice(1).map(t=>.013-.005*t)],0x8eb834,5,[0,...f.map(()=>s*.58)])
}

// Floating leaf whorls use the lake's wave function for their vertical
// positions, and are confined to sheltered margins of the lagoon.
function rosette(batch,x,z,size){
  const p=vec(x,.009,z)
  const n=6+Math.floor(rand()*4)
  for(let k=0;k<n;k++){
    const a=tau*k/n+z+offset(.29)
    const c=rgb(0x197e62).lerp(rgb(0x76bb39),rand()*.71)
    const r=size*(.76+rand()*.24)
    const d=polar(a,r,.008+.023*rand())
    const side=polar(a+PI*.5)
    const start=batch.b.length
    const knots=[[.0,.02],[.39,.108],[.68,.254],[.89,.247],[1,.036]]
    for(const [j,[u,w]] of knots.entries()){
      const m=at(p,d,u)
      batch.pt(at(m,side,-w*r),c)
      batch.pt(at(m,up,.006),c.clone().lerp(rgb(0xdcf573),.51))
      batch.pt(at(m,side,w*r),c.clone().multiplyScalar(.79))
      if(j){
        const n=start+j*3
        batch.i.push(n-3,n-2,n,n-2,n+1,n,n-2,n-1,n+1,n-1,n+2,n+1)
      }
    }
  }
}

export function meadowPlants(root){
  const leaves=new Shapes(),spikes=new Shapes(),low=new Shapes(),shade=new Shapes(),pads=new Shapes()
  const patches=[
    [-9.11,1.27,.82,.32],[-8.41,.11,.72,.38],[-7.84,-1.01,.74,.26],[-8.53,-5.65,1.05,.37],
    [-5.49,-2.68,1.02,.32],[-4.31,1.07,.72,.28],[-4.7,.21,.66,.31],[-3.73,-1.81,.62,.32],
    [-2.16,-1.58,.56,.32],[-2.69,1.19,.58,.35],[-1.64,1.2,.76,.36],[-.89,1.27,.51,.33],
    [-.32,1.42,.55,.28],[.049,.16,.54,.27],[.34,-.45,.58,.32],[.83,-.14,.46,.31],[.29,-2.41,.86,.32],
    [2.68,-.72,.73,.35],[2.77,-1.78,.67,.27],[3.47,-1.09,.83,.34],[3.48,-2.43,.73,.37],
    [4.34,-3.77,.47,.29],[5.49,-3.77,.69,.25],[8.76,-3.53,.56,.31],[9.49,-3.18,.42,.27],
    [-6.03,-6.76,.66,.37],[-3.55,-4.36,1.1,.34],[-2.36,-4.06,.56,.33],[-.63,-5.87,.92,.3],
    [2.56,-6.28,1.04,.33],[3.26,-6.67,1.2,.41],[-2.5,-9.56,1.31,.39],[.09,-9.52,.63,.36],
    [3.21,-9.41,.79,.33],[5.66,-9.96,.93,.36],[8.17,-6.69,.92,.31],[9.04,-7.41,.89,.35],
    [-6.27,-8.45,.83,.47],[-7.45,-8.49,.56,.37],[-3.96,-9.11,.67,.35],[-2.14,-8.94,.57,.29],
    [1.07,-4.31,.42,.34],[2.91,-2.12,.46,.44],[.035,-.73,.31,.25],[-.53,1.15,.35,.23]
  ]
  for(const [x,z,r,h] of patches){
    const count=portable?6:10
    for(let j=0;j<count;j++){
      const u=x+offset(r*1.44),v=z+offset(r)
      const y=surfaceAt(u,v)
      if(y<.047||Math.abs(u)>9.81||v< -10.68)continue
      if(u>3.92&&u<5.87&&v>-3.55&&v<-2.19)continue
      if(u>7.84&&v>-3.28&&v< -2.16)continue
      if(u>.67&&u<1.97&&v< -9.29)continue
      tuft(leaves,spikes,u,v,h*(.49+.63*rand()),.24,j%3===0)
    }
  }
  const dots=[
    [-4.16,1.75,1],[-3.39,1.19,3],[-3.18,-1.74,2],[-1.82,1.39,2],[-.57,1.57,1],
    [-.23,.49,3],[.56,.12,2],[.65,-.39,3],[1.04,-.05,1],[2.69,-.72,1],[3.025,-.07,3],
    [3.54,-1.06,2],[3.61,-1.88,3],[4.19,-2.66,3],[5.57,-3.36,1],
    [4.17,-3.41,2],[8.65,-3.31,3],[9.53,-3.07,2],[8.65,-5.89,1],[3.3,-6.21,1],
    [-.65,-5.79,3],[-3.42,-4.53,1],[-6.6,-3.25,2],[-8.41,.97,1],[-8.67,-5.79,3],
    [-4.52,-8.89,2],[.16,-9.42,3],[2.77,-9.17,2],[3.94,-9.48,3],[-5.31,1.81,2],[-.078,-.49,2],[.12,-.08,3],[-.79,1.19,3],[-1.47,1.22,2],
    [-3.56,-8.49,2],[-2.41,-8.84,1],[2.89,-2.15,3],[3.31,-1.832,2]
  ]
  for(const [x,z,hue] of dots)for(let i=0;i<(portable?8:15);i++){
    const a=i*2.4,r=.52*rand()**.67,u=x+cos(a)*r,v=z+.61*r*sin(a)
    const y=surfaceAt(u,v)
    if(y<.059||Math.abs(u)>9.82)continue
    const small=u>4&&v< -2.3&&v>-3.5
    groundcover(low,u,v,(.066+.065*rand())*(small?.62:1),rand()<.46?hue:0)
  }
  for(const [x,z,h] of [[-2.47,-2.36,.44],[-2.78,-2.26,.35],[-2.09,-2.11,.37],[-3.93,-2.11,.36],
    [-4.62,-1.88,.4],[-4.71,-2.42,.32],[-8.44,-8.93,.49],[-8.08,-9.19,.48],
    [-8.34,-5.83,.42],[4.39,-9.39,.36],[8.36,-6.31,.35],[8.78,-6.69,.42]])fern(shade,x,z,h)
  for(const [x,z] of [[-3.79,-.99],[-2.26,-.53],[-3.29,.14],[3.39,-.43],[.02,-8.835],
    [2.57,-8.61],[-3.51,-7.51],[-6.37,1.27],[-7.42,1.77],[1.72,-5.1],[-1.76,-.95]]){
    for(let i=0;i<11;i++){
      const a=i*2.399+offset(.57),r=(.076+.071*rand())*Math.sqrt(i)
      const u=x+cos(a)*r,v=z+sin(a)*r*.73,y=surfaceAt(u,v)
      if(y>-.034||y<-.58)continue
      rosette(pads,u,v,.037+rand()**1.41*.107)
    }
  }
  const s=leaves.finish(root,{name:'苔草 · 弧形折叶',flat:.17,lightness:1.058})
  s.material.fragmentShader=s.material.fragmentShader.replace('vec3 c=value*tint*brightness;',`
    vec3 c=value*tint*brightness;
    c+=tint*vec3(.049,.12,.042)*s*(1.-hi);
  `)
  spikes.finish(root,{name:'苔草 · 抽穗',flat:.22,lightness:1.18,cast:false})
  low.finish(root,{name:'草甸 · 三出叶与小花',lightness:1.31,cast:false})
  shade.finish(root,{name:'树荫 · 羽状蕨叶与卷芽',lightness:1.13})
  const mat=pads.finish(root,{name:'静湾 · 浮叶',lightness:.88}).material
  mat.vertexShader=mat.vertexShader.replace('void main() {',waveGLSL+'\nvoid main() {')
    .replace('tint=color;','p.y+=wave(position.xz);tint=color;')
}
