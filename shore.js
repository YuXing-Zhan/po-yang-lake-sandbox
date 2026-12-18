import {rand,sin,cos,PI,tau,surfaceAt as ground,abs,vec,clamp} from './land.js'
import {Shapes,rgb} from './craft.js'

// Each group is placed by hand. Golden stems mark the old reed edge, while
// new growth breaks up the outline and catches the light just above the water.
export function marsh(root){
  const rush=new Shapes(),plumes=new Shapes(),green=new Shapes(),flowers=new Shapes(),rock=new Shapes(),twigs=new Shapes()
  function cluster(x,z,size,number){
    for(let j=0;j<number;j++){
      const deg=j*2.39
      const px=x+cos(deg)*rand()*size*.39,pz=z+sin(deg)*rand()*size*.45
      const py=ground(px,pz)
      if(px>.71&&px<1.89&&pz< -9.15)continue
      if(py<-.18||abs(px)>9.92||pz>3.57||pz<-10.84)continue
      const h=(.60+.53*rand())*size*(px>3.82&&px<5.64&&pz>-3.54&&pz<-2.24?.49:1)
      const bend=(rand()-.25)*h*.28,lean=(rand()-.47)*h*.26
      const b=vec(px,py-.024,pz)
      const path=t=>b.clone().add(vec(t*t*bend,h*t,t*lean))
      const old=rand()<.63
      const col=old?0xc58a38:0x77a239
      const awn=rgb(0xe0a550).lerp(rgb(0xffefa7),rand()*.95)
      const sway=t=>t*t*h*.76
      const f=[0,.32,.66,.98]
      rush.stem(f.map(path),[.013,.011,.008,.005],[0x536034,col,col,0xe6c667],5,f.map(sway))
      for(let k=0;k<6;k++){
        const t=k/9+.052,a=deg+k*2.4
        const reach=(.24+.19*rand())*h*(1-.48*t)
        const p=path(t),d=vec(sin(a)*.74,0,cos(a))
        const q=p.clone().addScaledVector(d,reach).add(vec(.032,h*(.28+.32*rand())*(1-t)-reach*.29,0))
        folded(rush,p,q,.022+rand()*.021,a,old?(k<3?0xb29d39:0xd9b85b):(k<3?0x428434:0xbad338),sway(t),sway(t+.21),reach*.27)
      }
      const top=path(.98)
      const length=h*(.16+.14*rand())
      const point=t=>top.clone().add(vec(.081*t*h+(.11+3*bend/h*.14)*t*t*h,length*(t-.31*t*t),lean*t*.71))
      const grain=[0,.24,.49,.76,1]
      plumes.stem(grain.map(point),[.006,.026,.028,.021,.002].map(a=>a*h),[0xc58a44,awn,awn,0xf8dc94,0xfff1bb],5,grain.map(t=>sway(.98+.1*t)))
      for(let k=0;k<12;k++){
        const s=k/14
        const base=point(s),side=(k%2?1:-1)*(.028+.040*rand())*h
        const tip=point(s+.183).add(vec(side*(1-.48*s),(.046+.057*rand())*h,cos(k*2.2)*.063*h))
        plumes.leaf(base,tip,.011*h,k,awn,sway(.98+.1*s),sway(1+.1*s),.012)
        if(h>.53)plumes.leaf(base.clone().lerp(tip,.43),tip.clone().add(vec(.035*h,.019*h,.014*h)),.004*h,k+.41,0xffefbd,sway(.99+.1*s),sway(1+.1*s),.004)
      }
    }
  }
  for(const args of [[-4.55,1.66,.83,18],[-4.19,1.53,.56,8],[-4.56,.02,.66,13],[-3.6,-1.77,.58,9],
    [-2.01,-1.97,.78,14],[-1.73,-1.68,.46,7],[-1.12,1.45,.42,7],[-.15,-2.95,.64,10],
    [1.04,-1.03,.45,7],[3.15,-2.7,1.07,23],[3.58,-2.53,.69,10],[4.41,-2.53,.185,6],[2.89,-2.27,.52,6],
    [4.44,-.48,.51,9],[4.64,-.73,.65,12]])cluster(...args)
  // Cupped blades with a raised midrib and curved shoulders.
  function folded(batch,p,q,w,a,c,w0,w1,bow){
    const base=batch.b.length,tone=rgb(c)
    for(let j=0;j<=4;j++){
      const t=j/4, bend=w0*(1-t)+w1*t
      const m=p.clone().lerp(q,t)
      m.y+=bow*(1-(t*2-1)**2)
      const side=vec(cos(a),0,-sin(a)).multiplyScalar(w*[.22,.87,1,.66,.02][j])
      const val=tone.clone().multiplyScalar(.55+.76*t)
      batch.pt(m.clone().sub(side),val,bend)
      batch.pt(m.clone().add(vec(0,.33*side.length(),0)),val.clone().multiplyScalar(1.29),bend)
      batch.pt(m.clone().add(side),val.clone().multiplyScalar(.82),bend)
      if(j){
        const k=base+j*3
        batch.i.push(k-3,k-2,k,k-2,k+1,k,k-2,k-1,k+1,k-1,k+2,k+1)
      }
    }
  }
  function leaves(x,z,size,number,type=0){
    const y=ground(x,z)
    if(x>.71&&x<1.89&&z< -9.15)return
    if(x>3.86&&x<5.56&&z>-3.47&&z<-2.25)size*=.45
    for(let j=0;j<number;j++){
      const theta=j*2.4+rand()*.36
      const g=rand(),r=(.41+.54*g)*size
      const h=(.99-.67*g)*size
      const p=vec(x,y-.011,z),q=p.clone().add(vec(sin(theta)*r*.79,h+size*rand()*.24,cos(theta)*r))
      const tint=rgb(type?0x1c6b52:0x277d47).lerp(rgb(type?0x8cb639:0xbcd641),rand()**1.91)
      const w=size*(type?.098:.073)*(.71+rand()*.6)
      folded(green,p,q,w,theta,tint,0,h*.67,.29*size)
    }
  }
  const patches=[[-4.78,1.81,.55],[-4.71,1.61,.56],[-4.3,1.85,.39],[-4.38,.63,.34],[-4.67,-1.9,.35],
    [-3.72,-1.78,.43],[-2.2,-1.98,.53],[-1.57,-2.05,.41],[-1.68,-1.48,.36],[-3.5,1.12,.32],[-2.86,1.25,.33],
    [-1.38,1.91,.34],[-.52,1.52,.38],[-.02,.12,.28],[.22,-1.34,.26],[1.05,-.86,.29],[2.39,-2.94,.43],
    [2.93,-1.92,.47],[3.82,-1.43,.35],[4.28,-.14,.43],[4.77,-1.3,.47],[4.12,-2.12,.28],[3.58,-3.11,.35]]
  for(let [x,z,s] of patches){
    for(let k=0;k<7;k++){
      const dx=x+cos(k*2.41)*rand()*s, dz=z+sin(k*2.41)*rand()*s
      if(ground(dx,dz)<-.096||abs(dx)>4.96||abs(dz)>3.6)continue
      leaves(dx,dz,s*(.6+rand()*.59),10,k%2)
    }
  }
  function bloom(x,z,s,type){
    if(x>.71&&x<1.89&&z< -9.15)return
    const point=vec(x,ground(x,z)-.018,z)
    const top=point.clone().add(vec((rand()-.49)*.11,s,(rand()-.5)*.08))
    const w=s*.96
    flowers.stem([point,top],[.007,.004],0x7f9939,4,[0,w])
    const col=[0xffdb38,0xfff9ea,0xb195ed,0xffb733][type]
    const radius=.026+rand()*.024
    const angle=rand()*tau
    for(let k=0;k<5;k++){
      const a=angle+tau*k/5
      const q=top.clone().add(vec(sin(a),.17+cos(a)*.54,cos(a)).multiplyScalar(radius*.57))
      flowers.oval(q,[radius*.56,radius*.255,radius*.53],col,0,0,w,.15,.06)
    }
    flowers.oval(top.clone().add(vec(0,radius*.32,.008)),[radius*.43,radius*.34,radius*.4],type===0?0xf28319:0xffbd24,0,0,w,.08,.15)
  }
  const flecks=[[-4.23,1.91,.43,.34,22,0],[-3.64,1.18,.52,.28,15,1],[-4.43,.44,.32,.31,9,2],
    [-3.81,-1.86,.42,.29,14,1],[-2.56,-1.90,.62,.32,21,0],[-1.51,-2.58,.49,.31,18,1],
    [-.76,1.28,.46,.35,14,0],[-1.54,1.08,.34,.26,9,1],[.39,-.73,.42,.36,17,1],
    [.36,-2.66,.32,.24,9,0],[3.6,-1.7,.63,.31,22,0],[4.32,-1.39,.44,.29,8,1],
    [4.28,-.43,.55,.31,21,2],[4.05,-2.63,.43,.19,13,1],[3.12,-2.21,.34,.28,11,1]]
  for(let [x,z,r,h,n,type] of flecks){
    for(let j=0;j<n;j++){
      const a=rand()*tau,b=rand()**.59*r
      const dx=x+b*cos(a),dz=z+b*sin(a)*.65
      if(ground(dx,dz)>.093&&abs(dx)<4.96)bloom(dx,dz,h*(.86+rand()*.43),rand()<.11?3:type)
    }
  }
  const colors=[0xa17b53,0xaf9574,0x807b63,0x8d9867,0xbfb590,0x617058,0x78916a]
  for(let i=0;i<4600;i++){
    const x=rand()*9.9-4.95,z=rand()*7.1-3.55,y=ground(x,z)
    if(y<-.09||y>.112||sin(4*x-z*2)+sin(z*5+x)<.16)continue
    const s=rand()**5
    const r=.018+.071*s
    if(abs(x)+r>5.001||abs(z)+r>3.65)continue
    rock.oval([x,y-.004,z],[r,.54*r,r*1.01],colors[Math.floor(rand()*colors.length)],s>.42?1:0,.28,.0,(rand()-.5)*.64)
  }
  for(const [x,z,r] of [[-4.32,2.82,.22],[-4.12,2.47,.16],[-3.37,1.52,.11],[-3.24,1.43,.077],[-1.4,-1.61,.18],[-1.15,-1.79,.12],
    [-4.03,-.61,.102],[-3.69,-1.22,.16],[-.45,1.93,.16],[-.28,1.66,.1],[3.96,.22,.18],[4.19,.27,.155],[4.32,.20,.086],
    [2.34,-2.75,.13],[2.68,-2.17,.2],[1.51,-.75,.133]]){
    rock.oval([x,ground(x,z)-.02,z],[r,.84*r,r*1.1],0x7e8264,1,.38,0,.02,.38)
  }
  // A weathered willow bough caught in the silt.
  const a=vec(-3.86,.055,2.246),b=vec(-3.58,.123,2.05),c=vec(-3.34,.079,1.9)
  twigs.stem([vec(-4.11,.12,2.18),a,b,c,vec(-3.02,-.09,1.71)],[.058,.072,.058,.041,.012],[0x754e31,0x76532f,0x986a3a,0x9b7840,0x61432f],7)
  twigs.stem([b,vec(-3.5,.193,2.13),vec(-3.34,.22,2.21)],[.046,.028,.009],0x805031,6)
  twigs.stem([a,vec(-3.82,.077,2.45),vec(-3.7,-.093,2.61)],[.038,.023,.007],0x695038,6)
  const islands=[
    [-8.50,1.55,.76,13],[-5.83,1.62,.61,7],[-8.87,1.09,.55,7],[6.61,1.14,.68,13],[8.63,.77,.57,8],
    [7.56,1.07,.44,5],[9.18,-1.79,.72,10],[8.86,-5.67,.54,7],[7.93,-7.9,.64,10],[4.21,-9.19,.79,13],
    [1.87,-9.54,.46,4],[-.62,-9.36,.72,10],[-8.77,-8.96,.66,9],[-6.81,-8.27,.45,4],[-7.14,-4.27,.72,11],
    [-5.71,-2.51,.62,8],[-6.34,.83,.54,5],[-8.36,-6.08,.74,11],[-.56,-5.99,.5,6],[-4.06,-3.92,.71,9],
    [4.68,-4.12,.69,8],[3.81,-6.68,.54,7],[-9.25,2.07,.44,7],[9.3,2.83,.64,8]]
  for(const [x,z,s,n] of islands){
    cluster(x,z,s,n)
    for(let j=0;j<5;j++){
      const u=x+rand()*1.08-.54,v=z+rand()*.67-.32
      if(ground(u,v)>.007&&abs(u)<9.75&&v<3.49)leaves(u,v,.27+rand()*.26,8,j%2)
    }
    const hue=Math.floor(rand()*3)
    for(let j=0;j<10;j++){
      const u=x+(rand()-.43)*1.69,v=z+rand()*.84-.37
      if(ground(u,v)>.12&&abs(u)<9.91&&v<3.61)bloom(u,v,.22+rand()*.16,hue)
    }
  }
  // Mushrooms on the raised, litter-covered rim.
  const caps=new Shapes()
  for(const [u,v] of [[-9.12,1.42],[-8.93,1.29],[-8.4,1.66],[7.45,1.07],[-3.05,-1.82]]){
    for(let k=0;k<5;k++){
      const x=u+rand()*.39-.18,z=v+rand()*.21-.11,y=ground(x,z)
      if(y<.17)continue
      const h=.144+rand()*.21,r=.38*h,x1=x+.04*rand()
      caps.stem([[x,y-.015,z],[x1,y+h*.66,z],[x1,y+h,z]],[h*.109,h*.081,h*.15],0xffedc1,6)
      caps.oval([x1,y+h,z],[r,r*.73,r*.76],k%3===0?0xe58e29:0xc9662a,2,.10)
      caps.oval([x1,y+h-r*.21,z],[r*.99,r*.35,r*.75],0xffdd99,1)
      caps.oval([x1-r*.18,y+h+r*.60,z+.06*r],[r*.32,r*.11,r*.22],0xffc373,1)
    }
  }
  caps.finish(root,{name:'岸上 · 菌盖',lightness:1.23})
  rock.finish(root,{name:'浅滩 · 碎石',flat:.58,reflect:false})
  twigs.finish(root,{name:'岸边 · 断枝',flat:.37})
  rush.finish(root,{name:'苇 · 旧茎',flat:.26})
  plumes.finish(root,{name:'苇 · 花序',flat:.31,lightness:1.19,cast:false})
  green.finish(root,{name:'草甸 · 新芽',flat:.43,lightness:1.09})
  flowers.finish(root,{name:'春野 · 细花',flat:.29,lightness:1.59,cast:false})
}
