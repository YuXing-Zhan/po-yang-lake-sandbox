import * as T from 'three'
import {travel} from './rhythm.js'
import {Shapes,rgb} from './craft.js'
import {vec,Z_SCALE,rand,sin,cos,PI,tau,ground,clamp,abs} from './land.js'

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
  clams.finish(root,{name:'河蚌 · 生长纹',reflect:false,cast:false,lightness:1.49})
  grass.finish(root,{name:'湖底 · 带状叶',reflect:false,cast:false,lightness:1.29})
}
function fish(scene,school,offset,dy,sz,speed,phase){
  const body=new Shapes(),tail=new Shapes()
  const fin=school===2?0xff6c2d:school?0xfaa558:0xebc872
  const root=new T.Group()
  scene.add(root);root.name='小鱼';root.scale.setScalar(sz)
  const levels=[[-.218,.021,.012],[-.159,.037,.029],[-.067,.074,.039],[.027,.079,.044],[.114,.061,.033],[.166,.026,.018],[.19,.005,.006]]
  const n=14
  for(let j=0;j<levels.length;j++){
    const [x,h,w]=levels[j]
    for(let k=0;k<n;k++){
      const b=(k+.5)*tau/n
      const ink=cos(b)>.68?(school?0x458b8e:0x4a7c92):cos(b)>.31?0xbde6da:cos(b)>.0?0x6d9f9d:0xfff9cf
      const warm=cos(b)>.64?0xd68c2b:cos(b)>.22?0xfda638:cos(b)>-.32?0xffcc6a:0xfff1ba
      body.pt(vec(x,h*cos(b)*(school===2?1.24:1),w*sin(b)),(school===2||(school===3&&sz>1.47))?warm:ink)
      if(j){
        const m=j*n+k,l=j*n+(k+1)%n
        body.i.push(m-n,l-n,m,l-n,l,m)
      }
    }
  }
  body.stem([[-.083,.05,0],[-.064,.106,0],[.038,.064,0]],[.009,.008,.019],0x79a99d,6)
  for(const side of [-1,1]){
    body.oval([.122,.014,side*.032],[.018,.018,.007],0xfaaa51,2,0,0,0,.05)
    body.oval([.126,.017,side*.038],[.013,.013,.006],0x153841,1)
    body.oval([.131,.021,side*.043],[.004,.005,.002],0xffffff,1)
    body.stem([[.049,-.017,side*.041],[-.017,-.056,side*.062],[-.054,-.068,side*.06]],[.012,.015,.003],fin,6)
    body.stem([[-.069,-.054,.017*side],[-.131,-.09,.027*side]],[.013,.002],fin,5)
    tail.stem([[.02,0,0],[-.024,.018*side,0],[-.067,.039*side,0],[-.108,.086*side,0]],[[.021,.01],[.023,.007],[.036,.006],.003],fin,6)
  }
  body.finish(root,{name:'银鳞',reflect:false,cast:false,lightness:1.69,flat:.035})
  const finMesh=tail.finish(root,{name:'尾鳍',reflect:false,cast:false,lightness:1.59})
  finMesh.position.x=-.21
  root.rotation.order='YXZ'
  return t=>{
    const clock=travel(t,school*1.8+.22*phase,.87+.17*sz,.91)
    const v=clock.angle
    const a=v*speed+phase+.19*sin(2*v+phase)
    const rx=school?1.18:1.08
    const x=(school===2?6.87:school?2.41:-1.23)+offset+rx*cos(a)
    const z=3.087+.303*sin(a)
    const cruise=dy+.035*sin(3*a)+.044*sin(2*v+phase)
    // Rise gently when the shoal reaches the sill. Account for the whole fish.
    const clearance=Math.max(ground(x-.15,z),ground(x,z),ground(x+.15,z))+.165*sz+.041
    const y=(cruise+clearance+Math.sqrt((cruise-clearance)**2+.006))*.5
    const bend=sin(17*v+phase+.72*sin(v*4))
    if(school===3){
      root.position.set(9.032+.398*sin(a),dy+.085*cos(2*a),.98+1.69*cos(a)+offset)
      root.rotation.y=Math.atan2(1.69*sin(a),.398*cos(a))+bend*.039
    }else{
      root.position.set(x,y,Z_SCALE*z)
      root.rotation.y=-Math.atan2(.303*Z_SCALE*cos(a),-rx*sin(a))+bend*.044
    }
    root.rotation.z=.048*cos(3*a)+.056*cos(2*v+phase)
    finMesh.rotation.y=.51*bend*clock.speed+.083*sin(t*tau*.4+phase)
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
  return t=>{for(const update of fishSchool)update(t)}
}
