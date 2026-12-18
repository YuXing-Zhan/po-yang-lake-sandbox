import {Shapes,rgb} from './craft.js'
import {rand,sin,cos,vec,tau,PI,seedShapes,Z_SCALE,surfaceAt,waveGLSL} from './land.js'
import {portable} from './lights.js'

const offset=(s=1)=>(rand()-.5)*s
const point=(p,a,r,y=0)=>vec(p.x+cos(a)*r,p.y+y,p.z+sin(a)*r/Z_SCALE)
const colors=[0x508750,0x718c25,0x4d924e,0x749534,0x48834c,0x85a03c]
function orbicular(batch,base,r,angle){
  const col=rgb(colors[Math.floor(rand()*colors.length)])
  const hub=batch.pt(base,col.clone().multiplyScalar(.61))
  // Two rounded basal lobes, a notch at the petiole and a fine raised margin.
  const n=portable?14:22
  let prev=hub
  for(let j=0;j<=n;j++){
    const phi=.082+(tau-.164)*j/n
    const d=Math.abs(phi-PI)/PI
    const radius=r*(1-.192*cos(phi)-.654*d**21+.038*sin(6*phi+.23))
    const rise=r*(.034*cos(phi-.62)+.054+.026*sin(4*phi))
    const tip=angle+phi
    const a=batch.pt(point(base,tip,radius*.72,rise*.69),col.clone().multiplyScalar(j%3===0?1.26:.93))
    batch.pt(point(base,tip,radius,rise),col.clone().lerp(rgb(0xc0db60),.33+.22*sin(tip)))
    if(j)batch.i.push(hub,a,prev,prev,a,a+1,prev,a+1,prev+1)
    prev=a
    if(!portable&&j%4===2){
      const front=point(base,tip,radius*.81,rise*.84+.0011)
      const b=base.clone();b.y+=.00075
      const vein=batch.pt(point(b,tip+1.571,.0022),0xa9c950)
      batch.pt(point(b,tip-1.571,.0022),0xa9c950)
      batch.pt(front,0x85b653)
      batch.tri(vein,vein+1,vein+2)
    }
  }
}
function fringe(batch,p,r,a){
  const centre=p.clone()
  centre.y+=.51*r
  batch.stem([p,centre],[r*.074,r*.048],0x99a334,5)
  for(let i=0;i<5;i++){
    const dir=a+i*tau/5
    const reach=r*(.88+.18*rand())
    const start=batch.pt(centre,0xe78a0e)
    for(let j=0;j<=10;j++){
      const t=j/10
      const phi=dir+(t-.5)*1.184
      const end=reach*(.619+.337*sin(t*PI)+(j%2)*.119)
      const k=batch.pt(point(centre,phi,end*.62,reach*.246),0xffbd0b)
      batch.pt(point(centre,phi,end,reach*(.4+.078*cos(j))),j%2?0xfff489:0xffdc35)
      if(j)batch.i.push(start,k,k-2,k-2,k,k+1,k-2,k+1,k-1)
    }
  }
  batch.oval(centre.clone().add(vec(0,r*.24,0)),[r*.29,r*.22,r*.22],0xff9f14,0)
}
function floatingIsles(root){
  const leaves=new Shapes(),flowers=new Shapes(),shoots=new Shapes()
  const filled=[]
  for(const [x,z,spread,count] of [[-2.3,-.126,.64,18],[-3.52,-.46,.28,6],
    [-.88,.58,.32,6],[.404,-1.46,.43,15],[.95,-1.18,.23,7],
    [1.68,-3.96,.51,17],[-4.19,-6.36,.71,22],[3.38,-8.024,.54,13],
    [-5.97,.24,.71,20],[6.74,-4.05,.31,9],[3.13,-.763,.52,12],[-1.52,-6.34,.35,8]]){
    let n=0
    for(let i=0;i<count*2;i++){
      if(n>=count)break
      const turn=i*2.399+offset(.32)
      const reach=spread*Math.sqrt(i/(count*2))
      const c=point(vec(x,.012+.003*rand(),z),turn,reach)
      const r=(.075+rand()*.093)*(1-.28*reach/spread)
      const floor=surfaceAt(c.x,c.z)
      if(floor>-.054||floor<-.98||filled.some(([a,b,s])=>Math.hypot(c.x-a,(c.z-b)*Z_SCALE)<.79*(s+r)))continue
      if([0,1,2,3].some(a=>{const tip=point(c,a*1.57,r*.89);return surfaceAt(tip.x,tip.z)>.004}))continue
      filled.push([c.x,c.z,r])
      orbicular(leaves,c,r,turn+1.43)
      if((n===0||n===3||n===10)&&r>.084)fringe(flowers,point(c,turn+1.43,r*.29),r*.574,turn)
      const foot=point(c,turn,Math.abs(floor)*.31)
      foot.y=surfaceAt(foot.x,foot.z)-.025
      const lower=point(c,turn+.17,.112,-.021)
      lower.y=.67*foot.y
      const joint=point(c,turn+.7,.084,.30*foot.y)
      shoots.stem([foot,lower,joint,c],[.005,.0046,.0037,.0022],0x69813a,4)
      n++
    }
  }
  for(const [part,label,gain] of [[leaves,'荇菜 · 心形浮叶',1.34],[flowers,'荇菜 · 五裂缘毛花冠',1.37],[shoots,'荇菜 · 纤梗',.93]]){
    const obj=part.finish(root,{name:label,cast:part!==shoots,reflect:part===flowers,lightness:gain,flat:.33})
    if(!obj)continue
    const m=obj.material
    m.vertexShader=m.vertexShader.replace('void main() {',waveGLSL+'\nvoid main() {')
      .replace('tint=color;','p.y+=wave(position.xz)*smoothstep(-.119,.0,position.y);tint=color;')
  }
}


// Accreting sand holds scattered prostrate blades. Steeper banks expose
// a dark lip with hanging roots. Sample both from the triangle surface.
function floodLine(root){
  const seeds=new Shapes(),roots=new Shapes(),stones=new Shapes()
  const cobbles=[0x807351,0x8c885c,0xbfb08b,0x97694b,0x728576,0xc09869]
  for(let i=0;i<9600;i++){
    const x=rand()*19.56-9.78,z=rand()*12.94-10.72
    const y=surfaceAt(x,z)
    if(y<-.044||y>.159)continue
    if((x>.53&&x<2.31&&z<-8.1)||(x>3.73&&x<5.94&&z>-3.56&&z<-2.05))continue
    const dx=surfaceAt(x+.046,z)-surfaceAt(x-.046,z)
    const dz=surfaceAt(x,z+.034)-surfaceAt(x,z-.034)
    const slope=Math.hypot(dx,dz)/.092
    const face=Math.atan2(-dz,-dx)
    const pool=sin(x*1.93+z*1.66+cos(z*2.13))+cos(x*2.434-z*.92)+.36*sin(z*7.11-x*5.2)
    if(y<.054&&pool<.34&&slope<1.67){
      const s=.02+.083*rand()**2
      for(let j=0;j<4;j++){
        const c=point(vec(x,y,z),face+1.57+offset(.44),offset(.365))
        c.y=surfaceAt(c.x,c.z)-.009
        if(c.y<-.097||c.y>.122)continue
        const w=j?s*(.16+.52*rand()):s
        stones.oval(c,[w,w*(.27+rand()*.38),w*.73],cobbles[Math.floor(rand()*6)],j===0&&w>.075?1:0,.28,0,offset(.42),.28)
      }
    }
    if(y>.066&&y<.151&&slope>.27&&pool>-.91){
      const c=vec(x,y-.017,z)
      const color=rgb(0x297456).lerp(rgb(0xb3c846),.23+.58*rand())
      const l=.124+.218*rand()**2
      for(let k=0;k<(portable?5:9);k++){
        const a=face+offset(2.86)
        const h=l*(.32+rand()*.81)
        const b=point(c,a,h*.49,h*(.32+.18*rand()))
        const d=point(c,a,h,h*(.08-.48*rand()))
        d.y=Math.max(d.y,.018)
        const side=a+1.571
        const w=.014+.041*h
        const n=seeds.pt(c,color.clone().multiplyScalar(.44))
        seeds.pt(point(b,side,w),color.clone().multiplyScalar(.71),.055)
        seeds.pt(point(b,side,0,.46*w),color,.055)
        seeds.pt(point(b,side,-w),color.clone().multiplyScalar(1.16),.055)
        seeds.pt(d,color.clone().lerp(rgb(0xf9e787),k%4===0?.57:.23),.14)
        seeds.i.push(n,n+1,n+2,n,n+2,n+3,n+1,n+4,n+2,n+2,n+4,n+3)
      }
      if(slope>.77&&rand()<.46){
        for(let j=0;j<4;j++){
          const a=face+offset(1.34)
          const p=point(c,a+1.57,offset(.122))
          p.y=surfaceAt(p.x,p.z)-.007
          if(p.y<.026||p.y>.214)continue
          const b=point(p,a,.065+rand()*.061,-.017)
          const tip=point(b,a+offset(.63),.024+rand()*.047,-.051-rand()*.103)
          roots.stem([p,b,tip],[.011,.007,.0012],[0x655132,0xb49a53,0x906459],4)
        }
      }
    }
  }
  stones.finish(root,{name:'涨落带 · 卵石浅埂',reflect:false,cast:false,flat:.49})
  roots.finish(root,{name:'冲岸 · 细根',cast:false,flat:.37})
  seeds.finish(root,{name:'水际 · 倒伏叶与抽芽',lightness:1.17,flat:.26})
}

export function strand(root){
  seedShapes(678231)
  floatingIsles(root)
  seedShapes(914987)
  floodLine(root)
}
