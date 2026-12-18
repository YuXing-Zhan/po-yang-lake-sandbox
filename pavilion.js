import {Group} from 'three'
import {Shapes,rgb} from './craft.js'
import {cos,sin,tau,PI,rand,vec,surfaceAt,Z_SCALE} from './land.js'

const arc=PI/3
const turn=-.159
const polar=(a,r,h)=>vec(cos(a)*r,h,sin(a)*r)
const mid=(p,q,t=.5)=>p.clone().lerp(q,t)
const up=(p,d)=>p.clone().add(vec(0,d,0))
// Use separate vertices at each join so masonry, painted timber and ceramic
// retain readable corners independent of the lighting and viewing angle.
function face(batch,a,b,c,d,col){
  const i=batch.pt(a,col)
  batch.pt(b,col);batch.pt(c,col);batch.pt(d,col)
  batch.i.push(i,i+1,i+2,i,i+2,i+3)
}
function beam(batch,p,q,w,h,col){
  const along=q.clone().sub(p).normalize()
  const side=along.clone().cross(vec(0,1,0))
  if(side.lengthSq()<.0001)side.set(1,0,0)
  side.normalize().multiplyScalar(w*.5)
  const normal=side.clone().cross(along).normalize().multiplyScalar(h*.5)
  const v=[]
  for(const t of [p,q])for(const [a,b] of [[1,1],[-1,1],[-1,-1],[1,-1]]){
    v.push(t.clone().addScaledVector(side,a).addScaledVector(normal,b))
  }
  for(let j=0;j<4;j++){
    const k=(j+1)%4
    face(batch,v[j],v[j+4],v[k+4],v[k],col)
  }
  face(batch,v[0],v[1],v[2],v[3],col)
  face(batch,v[7],v[6],v[5],v[4],col)
}
function hex(batch,y1,y2,r1,r2,colors){
  for(let i=0;i<6;i++){
    const a=turn+i*arc,b=a+arc
    const p=polar(a,r1,y1),q=polar(b,r1,y1),r=polar(a,r2,y2),s=polar(b,r2,y2)
    const color=Array.isArray(colors)?colors[i%colors.length]:colors
    face(batch,p,r,s,q,color)
    // Top and soffit.
    const n=batch.pt(vec(0,y2,0),color)
    batch.pt(s,color);batch.pt(r,color);batch.tri(n,n+1,n+2)
    const k=batch.pt(vec(0,y1,0),color)
    batch.pt(p,color);batch.pt(q,color);batch.tri(k,k+1,k+2)
  }
}
function pillar(batch,point,radii,levels,col,steps=10){
  batch.stem(levels.map(y=>up(point,y)),radii,col,steps)
}
const tones=[0x707e78,0x8c957a,0x949684,0xb2af96,0x737d74,0x9c987e]
const trim=0xcd873e,red=0x9e402a,vermilion=0xcd5830,dark=0x4e3025,cream=0xfbe6af,jade=0x30746d
export function pavilion(lake){
  const base=new Group()
  base.position.set(1.42,0,-8.822)
  base.scale.set(1,1,1/Z_SCALE)
  lake.add(base)
  const rock=new Shapes(),wood=new Shapes(),roof=new Shapes(),detail=new Shapes()
  const level=.493,head=1.523
  const ground=p=>surfaceAt(p.x+base.position.x,p.z/Z_SCALE+base.position.z)
  // Low, worn stone outcrop with a narrow apron where it meets the lake.
  for(let k=0;k<39;k++){
    const a=tau*k/39
    const r=.79+.15*rand()+.044*sin(3*a)
    const foot=polar(a,r,0)
    const height=.074+.13*rand()
    if(ground(foot)>.08)continue
    const radius=.13+.18*rand()
    const center=up(foot,height-radius*.92)
    const col=tones[Math.floor(rand()*tones.length)]
    rock.oval(center,[radius,radius*1.23,radius*.83],col,1,.38,0,rand()*.44-.22)
    if(k%3!==2){
      rock.oval(up(center,.958*radius),[radius*.76,.29*radius,radius*.68],k%2?0x828d38:0x6e8e43,1,.21)
    }
    if(k%4===0){
      const pebble=polar(a,r+.17,0)
      pebble.y=ground(pebble)
      rock.oval(pebble,[.097,.152,.124],0x8a8874,1,.31)
    }
  }
  hex(rock,-1.08,.375,.938,.904,0x686359)
  for(let i=0;i<6;i++){
    const a=turn+i*arc,b=a+arc
    for(let j=0;j<3;j++){
      const r=.952-.013*j,y=.011+j*.123
      const p=polar(a,r,y),q=polar(b,r,y)
      for(let k=0;k<5;k++){
        const color=tones[(i*7+j*3+k)%tones.length]
        beam(rock,mid(p,q,k/5+.0034),mid(p,q,(k+1)/5-.0034),.082,.118,color)
      }
    }
  }
  hex(rock,.331,.392,.938,1.014,0x848575)
  hex(rock,.392,.407,1.016,1.016,0x696f62)
  hex(rock,.407,.473,1.027,1.027,0xc3b89c)
  hex(rock,.473,level,1.027,1.006,[0xd6cfaf,0xcdc6a8,0xdfd4b6])
  hex(rock,level+.0002,level+.005,.752,.751,0xe5d5aa)
  const access=turn+4.5*arc
  for(let j=0;j<3;j++){
    const top=level-.061*j
    const p=polar(access,.969+.196*j,top-.058)
    const q=polar(access+PI/2,.389,0)
    beam(rock,p.clone().sub(q),p.clone().add(q),.227,.116,0xb7b29a)
    beam(rock,up(p,.057).sub(q),up(p,.057).add(q),.232,.018,0xe2d7b6)
  }
  for(let k=0;k<4;k++){
    const p=polar(access,1.63+k*.307,0)
    p.x+=.056*k*k
    p.y=ground(p)+.016
    rock.oval(p,[.252,.061,.177],0xbdb89d,1,.18,0,.071*cos(k))
  }

  for(let i=0;i<6;i++){
    const angle=turn+i*arc
    const post=polar(angle,.81,0)
    pillar(rock,post,[.099,.093,.071,.071,.084,.062],[level,.535,.562,.592,.616,.632],
      [0x787265,0x9d9981,0xbeb696,0x8d8572,0xd4c59e,0x5f5747],8)
    pillar(wood,post,[.066,.055,.048,.053,.069],[.618,.745,1.371,head-.013,head+.037],
      [dark,vermilion,red,red,dark],12)
    for(const h of [.65,.69,1.395,1.436]){
      pillar(detail,post,[.057,.057],[h,h+.014],trim,12)
    }
    const next=polar(angle+arc,.81,0)
    const run=(y,t1,t2,w,h,c,m=wood)=>beam(m,up(mid(post,next,t1),y),up(mid(post,next,t2),y),w,h,c)
    // Low resting rails frame the view, with a full opening to the bank.
    if(i!==4){
      run(.651,.03,.97,.145,.048,0x6b3626)
      run(.679,.03,.97,.146,.013,0xcb7641)
      run(.855,.012,.988,.046,.035,red)
      for(let j=1;j<6;j++){
        const p=mid(post,next,j/6)
        beam(wood,up(p,.675),up(p,.85),.021,.022,j===3?0x9e452c:0x753723)
      }
      for(let t of [.16,.84]){
        const pt=mid(post,next,t)
        beam(wood,up(pt,level),up(pt,.651),.053,.054,dark)
      }
    }
    run(head-.066,0,1,.085,.104,red)
    run(head-.079,0,1,.089,.034,jade,detail)
    run(head-.116,0,1,.09,.013,trim,detail)
    run(head+.032,0,1,.104,.096,0x713422)
    run(head+.031,0,1,.112,.035,0x28646a,detail)
    // Interlocking bracket arms, diagonal braces and gilt pins.
    for(const t of [.087,.913]){
      const v=t<.5?1:-1
      const m=mid(post,next,t)
      beam(wood,up(m,head-.274),up(mid(post,next,t+.194*v),head-.101),.038,.053,0x853b25)
      beam(detail,up(m,head-.206),up(mid(post,next,t+.146*v),head-.103),.04,.019,trim)
      detail.oval(up(mid(post,next,t+.082*v),head-.135),[.024,.024,.025],0xe0a748,1)
    }
    const lateral=polar(angle+PI/2,.163,0)
    for(let k=0;k<3;k++){
      const center=polar(angle,.82+.076*k,head+.047*k)
      const d=lateral.clone().multiplyScalar(.56+k*.22)
      beam(wood,center.clone().sub(d),center.clone().add(d),.073,.049,k%2?0x285e5a:red)
      beam(wood,polar(angle,.741,center.y+.025),polar(angle,.986+.098*k,center.y+.025),.064,.049,k%2?vermilion:dark)
    }
  }
  hex(wood,1.582,1.633,.906,.876,0x632f23)
  hex(detail,1.564,1.58,.72,.75,0x36837b)
  hex(detail,1.55,1.566,.611,.631,0xd49441)
  hex(wood,1.539,1.552,.548,.558,0x8b4830)

  // Radial tiled panels are concave along the slope. Corners are swept up
  // independently so each projected eave describes one continuous curve.
  const tile=[0x315363,0x3d6472,0x335c71,0x294857,0x436673]
  const rafters=14
  const tipAt=(side,f,t)=>{
    const a=turn+side*arc
    const edge=Math.abs(2*f-1)
    const r=.062+1.285*t+.074*edge**4*t**3
    const y=1.655+.652*(1-t)**2+.159*edge**3*t*t+.036*t**7
    return mid(polar(a,r,y),polar(a+arc,r,y),f)
  }
  for(let i=0;i<6;i++){
    for(let j=0;j<rafters;j++){
      const f=j/rafters,g=(j+1)/rafters
      const c=tile[(i*11+j*7)%tile.length]
      for(let k=0;k<9;k++){
        const a=k/9,b=(k+1)/9
        const p=tipAt(i,f,a),q=tipAt(i,g,a),r=tipAt(i,f,b),s=tipAt(i,g,b)
        const l=.82+.178*(k%2)+.08*cos(i+j*.92)
        face(roof,p,q,s,r,rgb(c).multiplyScalar(l))
        face(wood,up(p,-.048),up(r,-.048),up(s,-.048),up(q,-.048),0x592b25)
        if(k===8){
          face(roof,r,s,up(s,-.031),up(r,-.031),0x243746)
          face(wood,up(r,-.031),up(s,-.031),up(s,-.066),up(r,-.066),red)
          beam(detail,up(r,-.049),up(s,-.049),.011,.008,trim)
        }
        if(j%2===1&&k>4)beam(wood,up(p,-.052),up(r,-.052),.028,.034,0x7b4028)
      }
      const line=Array.from({length:9},(_,k)=>up(tipAt(i,f,.17+k*.105),.003))
      roof.stem(line,line.map((_,k)=>.0055+.00129*k),0x5a828b,5)
      const end=line.at(-1)
      const d=tipAt(i,f,1)
      roof.oval(up(d,-.011),[.024,.023,.022],0x213846,1)
      const norm=polar(turn+arc*(i+.5),.012,0)
      detail.oval(up(end,-.007).add(norm),[.012,.012,.012],0x719595,0)
    }
    const rib=Array.from({length:11},(_,k)=>up(tipAt(i,0,k/10),.024+.062*(k/10)**6))
    rib.push(rib.at(-1).clone().add(polar(turn+i*arc,.058,.078)))
    roof.stem(rib,rib.map((_,j)=>.045-.009*j/11),0x203f4d,8)
    roof.stem(rib.map(p=>up(p,.029)),rib.map((_,j)=>.019-.005*j/11),0x659093,6)
    const end=rib.at(-1)
    detail.oval(end,[.037,.046,.037],0xd0984c,1)
    const bottom=tipAt(i,0,1)
    const woodline=[polar(turn+i*arc,.357,1.95),polar(turn+i*arc,.962,1.66),up(bottom,-.084)]
    wood.stem(woodline,[.052,.059,.042],[0x693427,red,0x623428],6)
    if(i%2!==0)continue
    // Three bronze wind bells, suspended at the pivot, with a leaf-shaped clapper.
    const bell=new Shapes()
    pillar(bell,vec(),[.005,.005,.026,.049,.053,.056],[0,-.071,-.087,-.122,-.164,-.172],
      [0x392e22,0xa7712e,0xd3a148,0xb5742a,0x8c511d,0xe1aa47],9)
    pillar(bell,vec(),[.004,.004],[-.172,-.246],dark,4)
    bell.leaf([0,-.212,0],[.004,-.344,.009],.034,turn+i*.61,0x149185,.062,.15,.012)
    const o=bell.finish(base,{name:'檐下 · 铜铃',cast:false,lightness:1.25})
    o.position.copy(up(bottom,-.082))
    o.material.vertexShader=o.material.vertexShader.replace('tint=color;',`
      float sway=.112*sin(3.*t+${(i*.41).toFixed(2)})+.062*sin(4.*t+1.06);
      p.xy=mat2(cos(sway),sin(sway),-sin(sway),cos(sway))*p.xy;
      tint=color;`)
  }
  pillar(roof,vec(),[.126,.134,.099,.072,.086,.049],[2.271,2.298,2.343,2.367,2.399,2.423],
    [0x193d45,0x3a6062,0x446e70,0x547f74,0x245159,0x6a7f6b],12)
  detail.oval([0,2.464,0],[.079,.09,.079],0xce8c38,2)
  pillar(detail,vec(),[.046,.024,.003],[2.518,2.56,2.665],[0x744f32,0xebc36a,0xffdb84],8)
  rock.finish(base,{name:'湖心小亭 · 石矶与踏步',flat:.66})
  wood.finish(base,{name:'湖心小亭 · 赭柱与梁架',lightness:1.22,flat:.31})
  roof.finish(base,{name:'湖心小亭 · 攒尖青瓦',flat:.46,lightness:1.14})
  detail.finish(base,{name:'湖心小亭 · 彩枋与宝顶',lightness:1.24,flat:.39})
}
