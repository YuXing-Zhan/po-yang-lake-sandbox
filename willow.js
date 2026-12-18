import {sin,cos,rand,surfaceAt,vec,tau,PI,clamp} from './land.js'
import {Shapes,rgb} from './craft.js'

const jitter=a=>(rand()-.5)*a
const at=(p,d,r=1)=>p.clone().addScaledVector(d,r)
const mix=(a,b,t)=>a.clone().lerp(b,t)
import {portable} from './lights.js'
// An asymmetric, furrowed bole. Ridges spiral with the cambium, extending
// from the spreading foot to the much narrower top fork.
function bole(batch,trunk,radii,size){
  const from=batch.b.length,n=18
  const colors=[0x443d35,0x52473c,0x615448,0x786350,0x725a46,0x856c53,0x655647,0x594a3a,0x4f432e]
  let u=vec(1,0,0)
  const grain=Array.from({length:n},(_,j)=>(j%2?.85:1.02)+jitter(.26))
  for(let k=0;k<trunk.length;k++){
    const along=trunk[Math.min(k+1,trunk.length-1)].clone().sub(trunk[Math.max(k-1,0)]).normalize()
    const v=vec().crossVectors(along,u).normalize()
    u=vec().crossVectors(v,along).normalize()
    const c=rgb(colors[k])
    for(let j=0;j<n;j++){
      const angle=tau*j/n+.103*k-.082*sin(k*1.5)
      const r=radii[k]*size*(grain[j]+.043*sin(2*k+3*j))
      const p=trunk[k].clone().addScaledVector(u,r*cos(angle)).addScaledVector(v,.83*r*sin(angle))
      const stain=.32+.94*clamp((grain[j]-.7)*2.1)+.19*cos(3*angle+k*.15)
      const tint=c.clone().multiplyScalar(stain).lerp(rgb(0x699532),clamp(.41+.56*sin(5*angle)-k*.19))
      batch.pt(p,tint)
      if(k){
        const j0=from+(k-1)*n+j,j1=from+(k-1)*n+(j+1)%n
        batch.i.push(j0,j1,j0+n,j1,j1+n,j0+n)
      }
    }
  }
}


// Every bud is attached to a segment of the same articulated shoot.
// Width and length vary along the shoot. A taper below the midrib makes
// each alternate leaf present either its upper blade or its pale underside.
function willowLeaf(mesh,base,d,angle,length,width,col,w,wt,detail){
  const along=d.normalize(),side=vec(cos(angle),0,.73*sin(angle))
  side.addScaledVector(along,-side.dot(along)).normalize().multiplyScalar(width)
  const lift=vec().crossVectors(side,along).normalize().multiplyScalar(width*.37)
  const pos=(t)=>at(base,along,length*t).add(vec(0,length*.39*t*(1-t),0))
  const tip=pos(1),a=mesh.pt(base,col.clone().multiplyScalar(.68),w)
  const mid=pos(.36),gain=col.clone().multiplyScalar(1.22)
  const wi=w*.64+wt*.36
  mesh.pt(at(mid,side),col,wi)
  mesh.pt(at(mid,side,-1),col.clone().multiplyScalar(.87),wi)
  if(!detail){
    mesh.pt(tip,gain,wt)
    mesh.i.push(a,a+1,a+2,a+1,a+3,a+2)
    return
  }
  mesh.pt(at(mid,lift),gain,wi)
  const q=pos(.71),wj=w*.29+wt*.71
  mesh.pt(at(q,side,.59),gain,wj)
  mesh.pt(at(q,side,-.57),col,wj)
  mesh.pt(tip,gain,wt)
  mesh.i.push(a,a+1,a+3, a,a+3,a+2, a+1,a+4,a+3, a+3,a+4,a+5, a+2,a+3,a+5, a+4,a+6,a+5)
}

const cubic=(a,b,c,d,t)=>{
  const u=1-t
  return a.clone().multiplyScalar(u*u*u).addScaledVector(b,3*t*u*u).addScaledVector(c,3*t*t*u).addScaledVector(d,t**3)
}
// The upright limbs of each Salix fork first. Finer boughs arch outwards;
// their flexible terminal growth then falls under its own weight.
function willow(root,x,z,size,lean,rotation,young=false){
  const wood=new Shapes(),buds=new Shapes(),foliage=new Shapes()
  const base=vec(x,surfaceAt(x,z)-.037,z)
  const dx=vec(cos(rotation),0,sin(rotation)*.73)
  const dz=vec(-sin(rotation),0,cos(rotation)*.73)
  const loc=(u,h,v)=>at(at(base,dx,u*size*lean),dz,v*size).add(vec(0,h*size,0))
  const trunk=[[0,-.122,.014],[-.013,.095,.006],[.013,.278,-.013],[.074,.53,-.04],
    [.085,.735,-.005],[.051,.94,.041],[.119,1.182,.015],[.18,1.47,-.07],[.116,1.76,-.076]].map(v=>loc(...v))
  bole(wood,trunk,[.232,.179,.132,.115,.104,.087,.067,.051,.025],size*(young?.82:1))
  for(let k=0;k<9;k++){
    const a=(k+rand()*.47)*tau/9,d=vec(cos(a),0,sin(a)*.73),run=(.34+.22*rand())*size
    const trace=(t,y)=>{
      const p=at(base,d,t*run).add(vec(.029*size*sin(t*5+k),0,.022*size*cos(t*4+k)))
      p.y=surfaceAt(p.x,p.z)+y*size
      return p
    }
    wood.stem([trunk[2],trace(.24,.091),trace(.48,.047),trace(.71,.008),trace(1,-.031)],
      [.082,.075,.05,.023,.005].map(w=>w*size),[0x584536,0x685448,0x6c5438,0x625334,0x4b512e],6)
    if(k%2===1)continue
    for(let j=0;j<6;j++){
      const t=.23+rand()*.45
      const p=trace(t,.214-.247*t).add(vec(jitter(.058),0,jitter(.05)).multiplyScalar(size))
      const a=(.014+.059*rand())*size
      buds.oval(p,[a,a*.58,a*.8],rand()<.5?0x81a336:0x50792d,0,.18,0,.27)
    }
  }
  function fall(start,heading,rise,reach,drop,shade,bend,short=false){
    const dir=vec(cos(heading),0,.73*sin(heading)),cross=vec(-sin(heading),0,.73*cos(heading))
    const sway=jitter(.083)*size
    const foot=at(start,dir,reach)
    const floor=Math.max(.04,surfaceAt(foot.x,foot.z))
    drop=Math.min(drop,Math.max(.23*size,start.y-floor-.063*size))
    const green=rgb(0x519c4a).lerp(rgb(0xc8df43),clamp(.17+shade*.69+jitter(.31)))
    green.lerp(rgb(0x2a9f65),young?.18:.02)
    const woodColor=rgb(0x94733f).lerp(rgb(0xc9b347),shade)
    const n=short?6:10
    const path=[],weights=[],diameters=[],bark=[]
    const bow=jitter(.08)*size
    for(let i=0;i<=n;i++){
      const t=i/n
      // A short outward lift becomes a nearly vertical pendant section.
      const horizontal=reach*(1-(1-t)**4)+sway*t*t
      const side=bow*t+.017*size*sin(4.6*t+heading)*t
      const p=at(at(start,dir,horizontal),cross,side)
      p.y+=rise*(1-(1-t)**5)-drop*t**1.52
      path.push(p);weights.push(bend+drop*(.048*t+.296*t*t)+reach*.094*t)
      diameters.push((.0056-.0043*t)*size)
      bark.push(woodColor.clone().lerp(green,.74*t))
    }
    // Triangular woody thread; leaf bases interpolate the exact drawn chords.
    foliage.stem(path,diameters,bark,3,weights)
    const count=Math.ceil((short?6:9)+13*drop/size)
    const phase=rand()*tau
    for(let j=0;j<count;j++){
      const t=.019+.966*(j+rand()*.64)/count,m=t*n,k=Math.floor(m),u=m-k
      const p=mix(path[k],path[k+1],u)
      const w=weights[k]+u*(weights[k+1]-weights[k])
      const a=phase+2.44*j+jitter(.34)
      const length=size*(.096+.071*rand())*(.68+.34*sin(PI*t))
      const width=length*(.077+rand()*.03)
      const branch=path[k+1].clone().sub(path[k]).normalize()
      const v=vec(cos(a)*.83,.19-.48*t+jitter(.46),sin(a)*.66).addScaledVector(branch,.53+.34*t)
      const tint=green.clone().lerp(rgb(0xe5ee65),.25*rand()+.068*t).multiplyScalar(.81+rand()*.32)
      const fine=!portable&&!short&&!young
      willowLeaf(foliage,p,v,a+PI*.5+jitter(.46),length,width,tint,w,w+.083,fine)
      if(j>2&&t<.73&&rand()<.019){
        const h=(.029+.018*rand())*size,offset=vec(cos(a)*h*.41,h,sin(a)*.31*h)
        const tip=at(p,offset)
        buds.stem([p,at(p,offset,.29),at(p,offset,.78),tip],[.004,.009,.008,.002].map(r=>r*size),
           [0xa59d3e,0xe7cd52,0xffdf63,0xffec94],4,[w,w+.009,w+.012,w+.015])
      }
    }
  }
  // scaffold base, elbow, end. Different forks overlap in depth and leave
  // openings so the trunk and sky show through opposite sides of the crown.
  const limbs=[
    [3,[-.19,.75,.01],[-.68,1.21,.13],[-1.08,1.59,.14]],
    [4,[.32,1.04,.21],[.62,1.05,.49],[.91,1.62,.58]],
    [4,[-.056,.93,-.19],[-.42,1.31,-.46],[-.53,1.79,-.89]],
    [5,[.26,1.11,-.02],[.52,1.32,-.35],[1.13,1.57,-.46]],
    [5,[-.13,1.34,.27],[-.28,1.44,.63],[-.39,1.79,.94]],
    [6,[.27,1.36,.08],[.46,1.68,.11],[.91,2.02,.16]],
    [6,[-.10,1.42,-.11],[-.25,1.71,.07],[-.68,2.07,.31]],
    [6,[.26,1.48,-.25],[.29,1.77,-.54],[.44,2.11,-.65]],
    [7,[.22,1.68,.14],[.09,1.85,.39],[.24,2.24,.51]],
    [7,[-.06,1.68,-.18],[-.17,1.91,-.19],[-.38,2.23,-.46]],
    [8,[.12,1.94,-.08],[.23,2.16,.04],[.27,2.47,-.03]],
    [8,[-.11,1.97,.02],[-.09,2.12,.13],[-.32,2.32,.21]]
  ]
  for(const [origin,one,two,three] of limbs){
    const source=trunk[origin],a=loc(...one),b=loc(...two),tip=loc(...three)
    tip.y+=size*jitter(.27)
    const pts=[source,a,b,tip]
    const branch=t=>cubic(...pts,t)
    const r=(.116-origin*.011)*size
    const rings=Array.from({length:9},(_,j)=>j/8)
    const spring=t=>.059*size*t*t
    const twirl=rand()*tau
    const nodes=rings.map(t=>branch(t).add(vec(.031*sin(t*13+twirl),.023*cos(17*t+twirl),.022*sin(17*t)).multiplyScalar(size*sin(PI*t))))
    wood.stem(nodes,rings.map(t=>.008*size+(r-.006)*(1-t)**1.27),
      rings.map(t=>rgb(0x594838).lerp(rgb(0x98804b),t*t)),7,rings.map(spring))
    const axis=Math.atan2((tip.z-base.z)/.73,tip.x-base.x)
    const outer=origin<=5
    for(let i=0;i<6;i++){
      const k=3+i
      const p=nodes[k],s=(i%2?1:-1)
      const heading=axis+s*(.38+rand()*.92)
      const direction=vec(cos(heading),0,.73*sin(heading))
      const spread=(.21+.29*rand())*size
      const height=(.185+.236*rand())*size*(origin>=7?.73:1)
      const reach=at(p,direction,spread).add(vec(0,height,0))
      const leader=at(p,direction,spread*.27).add(vec(0,height*.84,0))
      const elbow=at(mix(leader,reach,.69),direction,-.043*size).add(vec(.019*size,height*.14,.021*size))
      const joint=spring(k/8)
      const segments=Array.from({length:6},(_,q)=>cubic(p,leader,elbow,reach,q/5))
      wood.stem(segments,[.024,.019,.014,.011,.007,.004].map(r=>r*size*(i===5?.59:1)),
        [0x77583b,0x886a3b,0x957339,0x978033,0xa09039,0xaf9a35],4,
        segments.map((_,q)=>joint+q*.013*size))
      const n=young?4:6
      for(let j=0;j<n;j++){
        const slot=Math.min(5,1+j)
        const seed=segments[slot]
        const angle=heading+(j%2?1:-1)*(.19+rand()*1.22)
        // A window in the front curtain exposes the old fork and the new growth above.
        const window=clamp(1-Math.abs(seed.x-base.x-.16*size)/(.93*size))*clamp((seed.z-base.z)*3.7/size)
        const len=(.37+rand()**1.19*1.09+(outer?.39:.22)+.12*i/5)*size*(1-window*.64)
        const rad=(.114+.186*rand())*size
        const shine=clamp((seed.y-base.y)/size*.68-.68+.15*cos(angle*2))
        const lift=(.042+rand()*.104)*size
        fall(seed,angle,lift,rad,len,shine,joint+slot*.013*size)
      }
      if(!young){
        for(let j=0;j<2;j++){
          const slot=3+j
          fall(segments[slot],heading+s*(.32+j*.98),size*.075,size*(.19+rand()*.18),(.197+.42*rand())*size,
            .73,joint+slot*.013*size,true)
        }
      }
    }
  }
  const bark=wood.finish(root,{name:'垂柳 · 老干与多年生枝',flat:.24,lightness:1.18})
  // Fine fissures stay locked to the trunk when the view is moved.
  bark.material.fragmentShader=bark.material.fragmentShader.replace('vec3 c=value*tint*brightness;',`
    vec3 c=value*tint*brightness;
    float grain=world.x*73.+world.z*53.+8.*sin(world.y*2.6+world.z*5.);
    float seam=.67*sin(grain+sin(grain*.43))+.47*cos(grain*1.73+world.y*8.);
    c*=1.+.206*seam*(1.-smoothstep(.58,2.3,fwidth(grain)));
  `)
  buds.finish(root,{name:'垂柳 · 柔荑与根颈青苔',lightness:1.29,cast:false})
  const crown=foliage.finish(root,{name:'垂柳 · 垂枝与互生狭叶',lightness:1.1,flat:.21})
  crown.material.fragmentShader=crown.material.fragmentShader.replace('c=daylight(bounce(c,world,s),world);',`
    vec3 pale=vec3(.084,.138,.051);
    if(!gl_FrontFacing)c=c*vec3(.92,.99,1.04)+pale*.51;
    c+=vec3(.098,.092,.016)*s*leaf;
    c=daylight(bounce(c,world,s),world);
  `)
}
export function willows(root){
  willow(root,-4.83,-2.23,.85,-.71,.28,true)
  willow(root,-2.78,-2.77,1.34,1.013,-.29)
}
