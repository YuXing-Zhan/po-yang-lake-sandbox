import * as T from 'three'

// A plan-view field of plant density. Heights come from the same triangular
// surface that the viewer sees. The density texture only changes with geometry.
const size=512
const last=size-1
const clip=i=>Math.max(0,Math.min(last,i))
const noiseRadius=2
function sweep(input,r,vertical=false){
  const out=new Float32Array(input.length)
  const step=vertical?size:1
  const length=2*r+1
  for(let k=0;k<size;k++){
    const base=vertical?k:k*size
    let sum=0
    for(let i=-r;i<=r;i++)sum+=input[base+clip(i)*step]
    for(let i=0;i<size;i++){
      out[base+step*i]=sum/length
      sum+=input[base+clip(i+r+1)*step]-input[base+clip(i-r)*step]
    }
  }
  return out
}
function diffuse(a,r){
  const tmp=sweep(sweep(a,r),r,true)
  return sweep(sweep(tmp,r),r,true)
}
function topography(root){
  const {geometry:g}=root.getObjectByName('湖洲 · 地表')
  const {nx,nz}=g.userData.divisions
  const attr=g.getAttribute('position').array
  const heights=new Float32Array(size*size)
  for(let j=0;j<size;j++){
    const y=(j+.5)*nz/size,b=Math.floor(y),v=y-b
    for(let i=0;i<size;i++){
      const x=(i+.5)*nx/size,a=Math.floor(x),u=x-a
      const f=((nx+1)*b+a)*3+1,g=f+(nx+1)*3
      heights[j*size+i]=u+v<1?attr[f]*(1-u-v)+attr[f+3]*u+attr[g]*v:
        attr[g+3]*(u+v-1)+attr[f+3]*(1-v)+attr[g]*(1-u)
    }
  }
  return heights
}
export function canopyField(root){
  const heights=topography(root)
  const groundCover=new Float32Array(size*size),upper=new Float32Array(size*size)
  root.updateMatrixWorld(true)
  root.traverse(o=>{
    if(!o.isMesh||!o.geometry.attributes.bend)return
    const pos=o.geometry.attributes.position.array,v=o.matrixWorld.elements
    const tree=o.name.includes('柳'),rock=/石|蚌|倒木|枯枝/.test(o.name)
    const grass=o.name.startsWith('苔草')
    const weight=rock?.27:tree?.17:grass?.063:.096
    for(let i=0;i<pos.length;i+=3){
      const px=pos[i],py=pos[i+1],pz=pos[i+2]
      const x=v[0]*px+v[4]*py+v[8]*pz+v[12]
      const y=v[1]*px+v[5]*py+v[9]*pz+v[13]
      const z=v[2]*px+v[6]*py+v[10]*pz+v[14]
      const ix=Math.floor((x+10)*size*.05),iz=Math.floor((z+15)*size*.05)
      if(ix<0||ix>=size||iz<0||iz>=size)continue
      const k=iz*size+ix,d=y-heights[k]
      if(d>.56){
        upper[k]+=tree?.062:.019
      }else if(d>-.04){
        groundCover[k]+=weight*(1.1-d)
      }
    }
  })
  for(let k=0;k<groundCover.length;k++){
    groundCover[k]=Math.min(1.6,groundCover[k])
    upper[k]=Math.min(.78,upper[k])
  }
  const near=diffuse(groundCover,1),far=diffuse(groundCover,noiseRadius+2)
  const shade=diffuse(upper,9),slope=diffuse(heights,4)
  const data=new Uint8Array(size*size*4)
  for(let k=0;k<heights.length;k++){
    const c=4*k,density=near[k]*.82+far[k]*.47
    const cavity=Math.max(0,slope[k]-heights[k])
    data[c]=Math.round(255*(1-Math.exp(-density*1.76-cavity*4.2)))
    data[c+1]=Math.round(255*(1-Math.exp(-shade[k]*4.8)))
    data[c+2]=Math.round(255*Math.min(1,Math.max(0,(heights[k]+2.7)/4.23)))
    data[c+3]=Math.round(255*Math.min(1,Math.max(0,(slope[k]+2.7)/4.23)))
  }
  const result=new T.DataTexture(data,size,size,T.RGBAFormat)
  result.name='冠下漫射 · 林窗与近地遮蔽'
  result.minFilter=result.magFilter=T.LinearFilter
  result.needsUpdate=true
  return result
}
export const radiance=`
uniform sampler2D coverField;
uniform highp sampler3D volumeLight;
uniform vec4 shoreLife[4];
vec4 irradianceAt(vec3 p){
  return texture(volumeLight,(p+vec3(10.8,3.15,15.8))/vec3(21.6,9.,21.6));
}
vec4 coverAt(vec3 p){
  return texture2D(coverField,(p.xz+vec2(10.,15.))*.05);
}
vec3 bounce(vec3 rgb,vec3 p,float direct){
  vec4 field=coverAt(p);
  float gap=max(0.,p.y+2.7-field.b*4.23);
  float shelter=field.g*(1.-smoothstep(.0,2.98,gap));
  float contact=field.r*exp(-10.4*gap);
  float density=min(1.,shelter*.76+contact*1.18);
  vec3 occluded=mix(vec3(.35,.52,.59),vec3(.49,.64,.73),direct);
  vec3 indirect=mix(vec3(1.),occluded,density);
  if(p.x>3.55&&p.z< -2.65&&p.z> -5.68&&gap<.197){
    float contactShadow=0.;
    for(int i=0;i<4;i++){
      vec4 life=shoreLife[i];
      vec2 d=(p.xz-life.xy)/life.z;
      contactShadow+=life.w*exp(-1.35*dot(d,d));
    }
    indirect*=1.-contactShadow*(1.-smoothstep(.012,.157,gap));
  }
  vec3 reflected=vec3(.013,.046,.032)*(1.-direct)*shelter;
  vec4 irradiance=irradianceAt(p+vec3(.0,.135,.0));
  float sky=irradiance.a;
  vec3 skylight=mix(vec3(.66,.78,.91),vec3(1.05,1.026,.98),sky);
  vec3 bounceColor=irradiance.rgb;
  float luma=dot(bounceColor,vec3(.21,.70,.09));
  vec3 fill=mix(bounceColor,vec3(luma),.33);
  vec3 diffuse=fill*(.17+.295*(1.-direct))*sqrt(max(rgb,vec3(.015)));
  return rgb*indirect*skylight+reflected*.67+diffuse;
}
`
