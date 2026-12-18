import {CatmullRomCurve3} from 'three'
import {Shapes,rgb} from './craft.js'
import {vec,rand,PI,tau,sin,cos,clamp,surfaceAt} from './land.js'
import {portable} from './lights.js'

const locus=(nodes,t)=>{
  const u=(nodes.length-1)*clamp(t),i=Math.min(nodes.length-2,Math.floor(u))
  return nodes[i].clone().lerp(nodes[i+1],u-i)
}
const lerp=(p,q,t)=>p.clone().lerp(q,t)
const point=(p,d,t=1)=>p.clone().addScaledVector(d,t)
const lateral=a=>vec(cos(a),0,.73*sin(a))
const offset=m=>(rand()-.5)*m
const raised=(p,h)=>p.clone().add(vec(0,h,0))
const radial=(p,a,r,y=0)=>raised(point(p,lateral(a),r),y)

// A very fine rachis in the same plane as its paired leaflets.
function rachis(batch,centres,across,w,color,weights){
  for(let i=0;i<centres.length;i++){
    const m=centres[i]
    const width=w*(1-.85*i/centres.length)
    const a=batch.pt(point(m,across,-width),color,weights[i])
    batch.pt(point(m,across,width),color,weights[i])
    if(i)batch.i.push(a-2,a-1,a,a-1,a+1,a)
  }
}

// A straight axis and flared foot, irregular storeys of outward branches,
// short opposite shoots and two parallel rows of young soft needles.
function metasequoia(parent,x,z,height,seed,open){
  const wood=new Shapes(),sprays=new Shapes()
  const origin=vec(x,surfaceAt(x,z)-.045,z)
  const axis=t=>origin.clone().add(vec(.032*sin(8*t+seed)*t,t*height,.009*cos(t*5)*t))
  const at=[-.022,.018,.06,.19,.36,.55,.76,.93,1]
  const bark=[0x574031,0x774d3a,0x89583c,0xa2603b,0xac683c,0xb37644,0x98643e,0xba893b,0x9d9839]
  wood.stem(at.map(axis),[.061,.049,.034,.024,.021,.016,.010,.005,.0013].map(v=>v*height),bark,10)
  for(let k=0;k<8;k++){
    const a=tau*k/8+offset(.32)
    const p=radial(origin,a,.076*height)
    p.y=surfaceAt(p.x,p.z)-.027
    wood.stem([axis(.107),radial(axis(.026),a,.039*height),p],
      [.021,.018,.002].map(v=>v*height),[0x845137,0x75442e,0x653526],5)
  }
  function spray(base,a,len,incline,shade,flex){
    const arm=vec(cos(a),incline,sin(a)*.73)
    const side=lateral(a+PI/2)
    side.y=.12*cos(a+seed)
    const p=point(base,arm,len*.54),tip=point(base,arm,len)
    p.y+=len*.091;tip.y-=len*.046
    const c=rgb(0x1c8d75).lerp(rgb(0x9fdf58),shade)
    const end=c.clone().lerp(rgb(0xe1ed76),.29)
    rachis(sprays,[base,p,tip],side,.036*len,c,[flex,flex+.03,flex+.074])
    const n=portable?5:8
    for(let i=0;i<n;i++){
      const t=(i+.29)/n
      const root=t<=.54?lerp(base,p,t/.54):lerp(p,tip,(t-.54)/.46)
      const size=len*(.176+.181*sin(t*PI))*(1-.46*t)
      const width=len*(.075+.024*sin(t*PI))
      const w=flex+.072*t
      for(const s of [-1,1]){
        const mid=point(root,arm,size*.38)
        const endpt=point(mid,side,size*s)
        endpt.y+=len*(.063-.089*t)
        const a=sprays.pt(point(root,arm,-width*.55),c,w)
        sprays.pt(point(root,arm,width*.57),c,w)
        sprays.pt(endpt,end,w+.021)
        sprays.tri(a,a+1,a+2)
      }
    }
  }
  const layers=open?12:14
  for(let i=0;i<layers;i++){
    const q=i/layers,t=.206+q*.786
    const n=3+Math.floor(rand()*2.82)
    const angle=seed+i*2.39
    for(let j=0;j<n;j++){
      const a=angle+tau*j/n+offset(.47)
      const h=t+rand()*.035
      const p=axis(h)
      const r=height*(.246+offset(.069))*(1-.85*q)**.79*(i===0?.86:1)
      const d=lateral(a)
      const pos=f=>point(p,d,r*f).add(vec(0,r*(.18*f+.31*f*f-.123*sin(f*PI))+.071*q*f,0))
      const bend=f=>f*f*r*.147
      const levels=[0,.26,.52,.78,1]
      const widths=[.022,.017,.011,.007,.002].map(v=>v*height*(1-.48*q)*.37)
      wood.stem(levels.map(pos),widths,[0x81492d,0x805130,0x9d7542,0xa29d41,0x9dad38],4,levels.map(bend))
      const segs=4+Math.round((1-q)*3)
      if(i===0&&j%2===0)continue
      for(let k=0;k<segs;k++){
        const f=.215+.776*k/segs
        const branch=locus(levels.map(pos),f)
        for(const s of [-1,1]){
          const theta=a+s*(1.34-.71*f+offset(.32))
          const len=r*(.513-.229*f+.086*rand())+.018
          const bright=clamp(.16+q*.54+f*.21+offset(.34))
          const slope=.02+offset(.38)+q*.43
          spray(branch,theta,len,slope,bright,bend(f))
          if(k<segs-1&&(!open||k%2===0)){
            const tip=radial(branch,theta,len*.54,slope*len*.54+.091*len)
            spray(tip,theta+s*.68,len*.77,.21,bright*.82,bend(f)+.03)
          }
        }
      }
      spray(locus(levels.map(pos),.94),a,r*.326,.64,clamp(.54+q*.47),bend(.94))
    }
  }
  for(let k=0;k<8;k++)spray(axis(.964),k*2.4,height*.042,1.41,.87,.071)
  wood.finish(parent,{name:'水杉 · 直干与根张',flat:.35})
  sprays.finish(parent,{name:'水杉 · 对生二列扁叶',lightness:1.14,flat:.22})
}

// Ovate, slightly waved camphor blades have a short petiole. The two lateral
// veins leave the central rib close to the base, then follow each margin.
function camphorBlade(batch,p,a,r,incline,col,flex,detail){
  const d=lateral(a),side=lateral(a+PI/2)
  const pt=(t,s=0)=>{
    const q=point(p,d,r*t)
    q.y+=r*(t*incline+.59*t*(1-t)-.038*Math.abs(s))
    q.addScaledVector(side,r*.306*s)
    return q
  }
  const midcol=col.clone().lerp(rgb(0xf2e77c),.18)
  const a0=batch.pt(p,col,flex)
  let last=a0
  for(const [f,width] of [[.19,.13],[.46,1],[.75,.77]]){
    const w=flex+f*.043
    const i=batch.pt(pt(f,-width),col,w)
    batch.pt(raised(pt(f),r*.053),midcol,w)
    batch.pt(pt(f,width),col.clone().multiplyScalar(.86),w)
    if(i===a0+1)batch.i.push(a0,i,i+1,a0,i+1,i+2)
    else batch.i.push(last,i,i+1,last,i+1,last+1,last+1,i+1,i+2,last+1,i+2,last+2)
    last=i
  }
  const end=batch.pt(raised(pt(1),-.017*r),col.clone().multiplyScalar(1.24),flex+.043)
  batch.i.push(last,end,last+1,last+1,end,last+2)
  if(!detail)return
  for(const s of [-1,1]){
    const path=[[.24,.026],[.46,.55],[.75,.36]].map(([t,h])=>raised(pt(t,h*s),r*.039))
    rachis(batch,path,side,r*.018,midcol,[flex+.011,flex+.02,flex+.032])
  }
}

function pinnate(batch,p,angle,r,slope,c,w){
  const side=lateral(angle+PI/2)
  const d=lateral(angle)
  const n=6+Math.floor(rand()*3)
  const leaf=t=>raised(point(p,d,t*r),r*(slope*t+.61*t*(1-t)))
  const ts=Array.from({length:n+1},(_,i)=>i/n)
  rachis(batch,ts.map(leaf),side,.019*r,c,ts.map(t=>w+.084*t))
  for(let i=1;i<=n;i++){
    const t=i/n,base=leaf(t)
    for(const s of [-1,1]){
      const length=(.18+.13*sin(t*PI))*r*(.91+.19*rand())
      const tip=point(base,side,length*s).addScaledVector(d,length*(.23+.56*t))
      tip.y+=length*(.39-.55*t+offset(.31))
      const bend=w+.084*t
      batch.leaf(base,tip,length*.18,angle,c.clone().multiplyScalar(.82+rand()*.41),bend,bend+.052,length*.11)
    }
  }
}
// Broad, old evergreens and spreading, moisture-loving wingnuts. No solid
// crown geometry: the silhouette is formed entirely by attached leaf shoots.
function broadleaf(parent,x,z,h,rotation,species){
  const wood=new Shapes(),leaves=new Shapes()
  const camphor=species==='香樟'
  const origin=vec(x,surfaceAt(x,z)-.043,z)
  const axis=f=>radial(origin,rotation+sin(f*9)*.68,h*.079*f,h*f)
  const foot=camphor?.085:.054
  const t=[-.044,.027,.09,.22,.31,.43,.56,.68,.81]
  wood.stem(t.map(axis),t.map((v,k)=>(k===0?foot:k===1?foot*.78:k===2?foot*.63:foot*(.58-.58*v))*h),
    [0x584137,0x735340,0x755338,0x674735,0x85583c,0x764431,0x916346,0x82683b,0x74693b],9)
  for(let j=0;j<8;j++){
    const a=tau*j/8+rand()*.23
    const b=radial(origin,a,h*(.091+rand()*.059))
    b.y=surfaceAt(b.x,b.z)-.024
    const m=raised(lerp(axis(.012),b,.51),h*.016)
    wood.stem([axis(.115),m,b],[.028*h,.02*h,.004*h],[0x73523c,0x76603c,0x584535],5)
  }
  const small=h<1.49
  const n=small?8:camphor?16:12
  for(let i=0;i<n;i++){
    const f=i/(n-1),a=rotation+i*2.399+offset(.38)
    const y=.26+.52*f
    const seg=t.findIndex(v=>v>y)
    const start=lerp(axis(t[seg-1]),axis(t[seg]),(y-t[seg-1])/(t[seg]-t[seg-1])),r=(.411-.311*f*f+offset(.09))*h
    const high=(.29+.08*f+offset(.12))*h*(1-.42*f*f)
    const spine=[start,radial(start,a+.14,r*.26,high*.34),radial(start,a-.09,r*.57,high*.61),
        radial(start,a-.063,r*.79,high*.84),radial(start,a,r,high)]
    const arc=new CatmullRomCurve3(spine)
    const stepsOnArc=arc.getPoints(12)
    const w=Array.from({length:13},(_,j)=>.046*(j/12)**1.7)
    wood.stem(stepsOnArc,w.map((_,j)=>(.004+.022*(1-j/12)**1.19)*h*(1-.53*f)),
       w.map((_,j)=>rgb(0x624532).lerp(rgb(0x96693a),j/12)),6,w)
    const steps=small?5:camphor?8:7
    for(let k=0;k<steps;k++){
      const seg=1+Math.floor(k*4/steps)
      const base=spine[seg],flex=w[seg*3]
      const a1=a+(k%2===0?1:-1)*(.53+rand()*1.39)
      const length=(.081+.092*rand())*h
      const height=(.087+.076*rand())*h
      const elbow=radial(base,a1-.13,length*.46,height*.59)
      const tip=radial(base,a1,length,height)
      const pts=[base,elbow,tip]
      wood.stem(pts,[.009*h,.005*h,.001*h],[0x895437,0x947236,0x8d9536],4,[flex,flex+.026,flex+.055])
      const cc=camphor?rgb(0x0e634d).lerp(rgb(0x7cbd37),clamp(f*.77+offset(.41))):
         rgb(0x327d42).lerp(rgb(0xb1cf49),clamp(.14+f*.72+offset(.51)))
      for(let j=0;j<(small?4:camphor?6:5);j++){
        const origin=j<2?elbow:tip
        const angle=a1+j*2.42+offset(.52)
        const reach=h*(.051+.054*rand())
        const slope=offset(.72)+.26
        const end=radial(origin,angle,reach,reach*slope)
        const bend=flex+(j<2?.026:.055)
        const tint=cc.clone().multiplyScalar(.84+.37*rand())
        if(!camphor){
          pinnate(leaves,origin,angle,reach*1.84,slope,tint,bend)
          continue
        }
        const color=rand()<.048?rgb(0xc67c38):tint
        rachis(leaves,[origin,end],lateral(angle+PI*.5),h*.0021,rgb(0x8c6834),[bend,bend+.066])
        const count=portable||small?6:9
        for(let m=0;m<count;m++){
          const f=.03+m/count
          const len=(.054+.048*rand())*h
          const direction=angle+(m%2?1:-1)*(1.46-f*.48+offset(.69))
          const young=m===count-1
          const hue=young?color.clone().lerp(rgb(0xb4d647),.43):color
          camphorBlade(leaves,lerp(origin,end,f),direction,len,slope*.76+offset(.71),hue,
            bend+f*.066,!portable&&!small&&m%4===1)
        }
      }
    }
  }
  wood.finish(parent,{name:species+' · 侧枝与主干',flat:.34,lightness:1.08})
  leaves.finish(parent,{name:species+(camphor?' · 三出脉卵叶':' · 羽状复叶'),lightness:camphor?1.03:1.16,flat:.19})
}
export function woodland(root){
  broadleaf(root,-8.16,-9.36,3.06,.93,'香樟')
  metasequoia(root,-6.64,-8.92,2.91,2.81,true)
  metasequoia(root,-5.53,-9.72,3.93,.9,false)
  metasequoia(root,-4.7,-9.68,2.49,1.79,true)
  // Three uneven groups recede towards the high bank. The open gaps
  // between them frame the pavilion and the two crossing flight paths.
  broadleaf(root,-8.48,-6.02,1.76,.29,'枫杨')
  broadleaf(root,-9.08,-5.48,1.03,1.58,'枫杨')
  broadleaf(root,-7.87,-5.33,.86,-.42,'香樟')
  broadleaf(root,8.56,-6.67,2.03,2.94,'枫杨')
  broadleaf(root,9.14,-7.83,1.41,1.27,'香樟')
  broadleaf(root,8.05,-7.46,1.06,.46,'枫杨')
  broadleaf(root,4.81,-9.64,1.71,2.4,'香樟')
  broadleaf(root,3.93,-9.64,1.14,1.28,'香樟')
  broadleaf(root,5.68,-10.32,1.32,2.03,'枫杨')
}
