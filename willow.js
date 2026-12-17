import {sin,cos,rand,ground,vec,tau,PI,clamp} from './land.js'
import {Shapes,rgb} from './craft.js'
export function willows(root){
  const branches=new Shapes(),clumps=new Shapes(),fronds=new Shapes()
  function tree(x,z,size,lean,cool=0,near=true){
    const base=vec(x,ground(x,z)-.052,z)
    function loc(a,y,b){return base.clone().add(vec(a*.98,y,b*.76).multiplyScalar(size))}
    const stem=[loc(0,-.18,0),loc(-.04,.12,.02),loc(.018,.4,0),loc(.19*lean,.68,-.02),loc(.26*lean,.91,.02),loc(.23*lean,1.22,-.07),loc(.39*lean,1.59,-.18),loc(.4,1.81,-.16)]
    branches.stem(stem,[.28,.205,.154,.142,.112,.09,.052,.012].map(v=>v*size),[0x3f3731,0x523e2a,0x835536,0x966137,0x946335,0x855631,0x785334,0x765231],9)
    for(let i=0;i<10;i++){
      const a=tau*rand(),r=.32+rand()*.35
      const b=loc(cos(a)*r,.04,sin(a)*r)
      b.y=ground(b.x,b.z)-.05
      branches.stem([stem[2],stem[1].clone().add(vec(cos(a)*size*.216,-.04,sin(a)*size*.2)),b],[.106*size,.081*size,.015],0x634631,6)
    }
    const anchors=[
      [-.92,1.32,.17,.56],[-.69,1.54,-.38,.62],[.10,1.83,-.64,.72],
      [.87,1.62,-.29,.69],[1.37,1.28,.25,.49],[1.01,1.46,.59,.60],
      [.26,1.83,.46,.70],[-.44,1.61,.52,.53],[.38,2.04,-.1,.65],[-.21,1.98,.04,.56]
    ]
    let k=0
    for(const [u,y,v,r] of anchors){
      const main=loc(u*lean,y,v)
      const root=stem[k%3+2]
      const elbow=main.clone().lerp(root,.47);elbow.y-=.16*size
      const spur=main.clone().lerp(elbow,.49);spur.x+=.07*lean
      branches.stem([root,elbow,spur,main],[.09,.058,.03,.011].map(s=>s*size),[0x603e2c,0x764c2d,0x8b602d,0x638137])
      const foliage=rgb(0x278941).lerp(rgb(0x97d13c),clamp(y-1.21)).lerp(rgb(0x228c77),cool)
      const rad=r*size
      // Irregular rounded pads of sunlit leaves.
      clumps.oval(main,[rad*.94,rad*.60,rad*.70],foliage,2,.17,.08,rand()*.42-.21)
      for(let j=0;j<(near?13:8);j++){
        const a=j*2.4
        const p=main.clone().add(vec(.69*sin(a),rand()*.64-.19,.51*cos(a)).multiplyScalar(rad))
        const s=(.24+.25*rand())*rad
        const cc=foliage.clone().lerp(rgb(0xd9ef51),rand()*(.47-.29*cool)).multiplyScalar(.91+.15*rand())
        clumps.oval(p,[s*1.05,s*.81,s*.80],cc,1,.23,.092,rand()*.9-.45)
        for(let f=0;f<(near?7:4);f++){
          const b=rand()*tau,reach=rand()*.31+.77
          const point=p.clone().add(vec(sin(b)*.8,rand()*.75,cos(b)).multiplyScalar(s*reach))
          fronds.leaf(point,point.clone().add(vec(sin(b)*.07,-.033+rand()*.15,cos(b)*.12)),.025+rand()*.029,b+.15,cc,.11,.17,.02)
        }
      }
      // Curved flexible whips emerge from the pads and split into pointed leaflets.
      const count=near?19:12
      for(let j=0;j<count;j++){
        const a=tau*(j+rand())/count
        const reach=rad*(.79+rand()*.43)
        const length=size*(.27+rand()*.64+(k<8?.37:0))*(k===7||k===6?.73:1)
        const tension=(.1+.13*rand())*size,dx=sin(a),dz=cos(a)
        const lift=(rand()-.48)*.21*size
        const path=t=>main.clone().add(vec((dx*(reach+tension*sin(t*PI*.87))+.085*t*t)*.97,lift-length*t,dz*(reach+tension*sin(t*PI))*.74))
        const strand=rgb(0x359443).lerp(rgb(0xd0e652),rand()).lerp(rgb(0x378863),cool).multiplyScalar(.76+rand()*.36)
        const sway=t=>(.09+t*t*.75)*length
        const nodes=[0,.25,.5,.75,1]
        fronds.stem(nodes.map(path),[.012,.010,.008,.006,.003],strand,4,nodes.map(sway))
        const leafCount=near?11:7
        for(let f=0;f<leafCount;f++){
          const t=(f+rand()*.63)/leafCount,w=(f%2?1:-1)*(.04+rand()*.062)*size
          const p=path(t),d=path(t+.08).add(vec(w,-.043*size,cos(a+f)*.048*size))
          fronds.leaf(p,d,.014*size+.011*rand(),a*.21+f*.63,strand,sway(t),sway(t+.08),.009)
        }
      }
      k++
    }
  }
  tree(-4.66,-2.01,.81,-.91,.29)
  tree(-2.74,-2.71,1.36,1.09,.015)
  tree(-8.01,-9.09,1.58,-.98,.46,false)
  tree(-6.41,-9.86,1.06,.84,.34,false)
  tree(8.79,-6.68,.95,-.91,.26,false)
  branches.finish(root,{name:'柳 · 干'})
  clumps.finish(root,{name:'柳 · 冠',flat:.38})
  fronds.finish(root,{name:'柳 · 丝',cast:false,lightness:1.1})
}
