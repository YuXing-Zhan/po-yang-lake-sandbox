import * as T from 'three'
import {uniforms,vec,cos,sin,tau,rand,geo,put} from './land.js'
import {breezeField} from './wind.js'
import {shade,shadows} from './lights.js'
export const rgb=(c)=>c?.isColor?c.clone():new T.Color(c)
export const V=(p)=>p.isVector3?p.clone():vec(...p)
const sph=new Map()
function sphere(n){
  if(!sph.has(n)){
    let g=new T.IcosahedronGeometry(1,n)
    const pts=[],ids=[],cache=new Map()
    const v=g.attributes.position
    for(let i=0;i<v.count;i++){
      const p=vec().fromBufferAttribute(v,i)
      const key=p.toArray().map(a=>a.toFixed(4)).join('/')
      if(!cache.has(key)){cache.set(key,pts.length);pts.push(p)}
      ids.push(cache.get(key))
    }
    g.dispose()
    sph.set(n,{pts,ids})
  }
  return sph.get(n)
}
// Batch a whole plant community in one mesh, keeping each vertex's response to wind.
export class Shapes {
  constructor(){this.v=[];this.c=[];this.i=[];this.b=[]}
  pt(p,col,w=0){
    let c=col.isColor?col:rgb(col)
    this.v.push(p.x,p.y,p.z);this.c.push(c.r,c.g,c.b);this.b.push(w)
    return this.b.length-1
  }
  tri(a,b,c){this.i.push(a,b,c)}
  oval(center,dims,color,detail=1,rough=0,sway=0,angle=0,contrast=.38){
    const c=V(center),size=V(dims),cc=rgb(color)
    const {pts,ids}=sphere(detail),offset=this.b.length
    for(const u of pts){
      const n=u.clone().multiply(size)
      if(rough)n.multiplyScalar(1+rough*(rand()-.5))
      if(angle)n.applyAxisAngle(vec(0,0,1),angle)
      const l=1+contrast*(u.y-.35)
      this.pt(n.add(c),cc.clone().multiplyScalar(l),sway)
    }
    for(let j=0;j<ids.length;j++)this.i.push(offset+ids[j])
  }
  // Parallel transported tube through a series of tapering rings.
  stem(points,radii,color,steps=7,weights=null){
    const ps=points.map(V)
    let up=vec(1,0,0)
    const start=this.b.length
    for(let i=0;i<ps.length;i++){
      const along=ps[Math.min(i+1,ps.length-1)].clone().sub(ps[Math.max(i-1,0)]).normalize()
      if(Math.abs(up.dot(along))>.97)up.set(0,0,1)
      const across=vec().crossVectors(along,up).normalize()
      up=vec().crossVectors(across,along).normalize()
      const r=radii[i], base=rgb(Array.isArray(color)?color[i]:color)
      for(let k=0;k<steps;k++){
        const a=k*tau/steps
        const w=Array.isArray(r)?r:[r,r]
        const pt=ps[i].clone().addScaledVector(up,w[0]*cos(a)).addScaledVector(across,w[1]*sin(a))
        this.pt(pt,base.clone().multiplyScalar(1+.07*cos(a*3)),weights?weights[i]:0)
        if(i){
          const a=start+(i-1)*steps+k,b=start+(i-1)*steps+(k+1)%steps
          this.i.push(a,b,a+steps,b,b+steps,a+steps)
        }
      }
    }
    const end=start+(ps.length-1)*steps
    for(let k=1;k<steps-1;k++)this.i.push(start,start+k+1,start+k,end,end+k,end+k+1)
  }
  // Folded, hand-shaped leaf with a central ridge.
  leaf(p0,p1,width,angle,color,w0=0,w1=0,bend=.016){
    const a=V(p0),b=V(p1)
    const mid=a.clone().lerp(b,.45)
    const d=vec(cos(angle),0,sin(angle)).multiplyScalar(width)
    const n=vec(-sin(angle)*bend,bend*.3,cos(angle)*bend)
    const c=rgb(color),w=w0*.55+w1*.45
    const idx=this.pt(a,c.clone().multiplyScalar(.63),w0)
    this.pt(mid.clone().add(d),c,w)
    this.pt(mid.clone().add(n),c.clone().multiplyScalar(1.2),w)
    this.pt(mid.clone().sub(d),c.clone().multiplyScalar(.91),w)
    this.pt(b,c.clone().multiplyScalar(1.24),w1)
    this.i.push(idx,idx+1,idx+2,idx,idx+2,idx+3,idx+2,idx+1,idx+4,idx+3,idx+2,idx+4)
  }
  finish(parent,{reflect=true,cast=true,name='Plants',lightness=1,flat=.13}={}){
    if(!this.v.length)return
    const mesh=put(parent,geo(this.v,this.c,this.i,this.b),toon(lightness,flat))
    mesh.name=name
    return shade(mesh,reflect,cast)
  }
}

export function toon(lightness=1,flat=.13){
  return new T.ShaderMaterial({
    uniforms:{...uniforms,brightness:{value:lightness},facet:{value:flat}},
    side:T.DoubleSide,vertexColors:true,
    vertexShader:`
      attribute float bend;
      ${breezeField}
      uniform float clockSec;
      varying vec3 tint;varying vec3 world;varying vec3 wn;
      void main() {
        vec3 p=position;
        float t=clockSec*.62831853;
        float gust=windAt(p.xz*vec2(1.,1.369863),p.y,t);
        p=flexPlant(p,bend,t,gust);
        tint=color;
        world=(modelMatrix*vec4(p,1.)).xyz;
        wn=(normalMatrix*normal)*mat3(viewMatrix);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }
    `,
    fragmentShader:`
      uniform float facet,brightness;
      varying vec3 tint;varying vec3 world;varying vec3 wn;
      ${shadows}
      void main(){
        if(mirrorPass>.5 && world.y<-.007) discard;
        vec3 f=normalize(cross(dFdx(world),dFdy(world)));
        vec3 n=normalize(mix(normalize(wn+vec3(.00001)),f,facet));
        vec3 eye=normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]));
        float ndv=abs(dot(n,eye));
        float light=dot(n,solar);
        float bias=mix(.006,.013,1.-abs(light));
        float s=sunlight(world+n*bias);
        // Broad cool skylight still penetrates white down in a passing shadow.
        float down=smoothstep(.55,.83,min(tint.r,min(tint.g,tint.b)));
        float rim=1.-min(1.,ndv);
        rim*=rim;
        float leaf=smoothstep(.01,.23,tint.g-max(tint.r*.9,tint.b));
        // Three painted values. The warmest light rolls off on white feathers.
        float trans=smoothstep(-.36,-.21,light);
        float hi=smoothstep(.41,.54,light)*s;
        vec3 shade=mix(vec3(.376,.527,.724),vec3(.092,.376,.481),leaf);
        vec3 mid=mix(vec3(.836,.921,.978),vec3(.684,.856,.796),leaf);
        vec3 value=mix(shade,mid,trans);
        value=mix(value,vec3(1.205,1.155,1.016),hi);
        value*=mix(vec3(.339,.525,.781),vec3(1.),s);
        value+=vec3(.285,.222,.134)*down*(1.-s)*smoothstep(-.91,.61,n.y);
        vec3 c=value*tint*brightness;

        float scatter=(.11+.16*rim)*s*leaf*max(0.,-light);
        c+=vec3(1.11,1.26,.29)*scatter*tint.g;
        float contour=smoothstep(.42,.87,rim)*smoothstep(-.41,.35,light)*s;
        c+=vec3(.132,.135,.071)*hi*rim+vec3(.098,.103,.063)*contour;
        c+=vec3(.084,.107,.061)*leaf*max(.0,-light)*s*smoothstep(.14,.46,tint.g);
        c+=vec3(.009,.029,.026)*max(0.,-n.y)*max(.09,tint.g);
        // Narrow, coloured contour on the side facing away from the sun.
        float edge=smoothstep(.37,.93,rim)*(1.-hi*.87);
        c=mix(c,c*vec3(.388,.596,.69),edge*.91);
        c=mix(c,c*vec3(.39,.89,.91)+vec3(.0,.093,.091),smoothstep(.0,1.33,-world.y));
        if(world.y<-.02){
          vec2 net=refractedLight(world);
          c*=mix(.92,1.14,net.y);
          c+=vec3(.21,.334,.225)*net.x*max(.0,n.y*.67+dot(n,solar)*.38)*(.27+.73*s);
        }
        c=daylight(bounce(c,world,s),world);
        vec3 over=max(c-.825,vec3(0.));
        c=min(c,vec3(.825))+.185*over/(over+.185);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }
    `})
}
