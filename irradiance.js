import * as T from 'three'
import {surfaceAt,Z_SCALE} from './land.js'

// Diffuse light transport on a small world-space volume. Albedo and opacity
// are taken from the actual bank, leaf and roof meshes at scene construction.
// The field is stationary. Direct shadows are rendered from the animated
// geometry separately, so moving animals sample the same bounce as the land.
const n=96,levels=40,cell=.225,row=n*levels,count=n*n*levels
const minX=-10.8,minY=-3.15,minZ=-15.8
export function irradiance(root,sun){
  const weight=new Float32Array(count)
  const paint=new Float32Array(count*3)
  const cover=new Float32Array(count)
  const light=new Float32Array(count)
  const sky=new Float32Array(count)
  root.updateMatrixWorld(true)
  root.traverse(mesh=>{
    if(!mesh.isMesh||!mesh.geometry.attributes.bend)return
    const flags=mesh.name
    const fine=/垂枝|狭叶|复叶|扁叶|卵叶/.test(flags)
    const scale=fine?.0027:/苔草|苇|草甸|春野/.test(flags)?.009:/瓦|梁|石|干/.test(flags)?.112:.024
    const pos=mesh.geometry.attributes.position.array
    const col=mesh.geometry.attributes.color.array,m=mesh.matrixWorld.elements
    for(let i=0;i<pos.length;i+=3){
      const x=pos[i],y=pos[i+1],z=pos[i+2]
      const ix=Math.floor((m[0]*x+m[4]*y+m[8]*z+m[12]-minX)/cell)
      const iy=Math.floor((m[1]*x+m[5]*y+m[9]*z+m[13]-minY)/cell)
      const iz=Math.floor((m[2]*x+m[6]*y+m[10]*z+m[14]-minZ)/cell)
      if(ix<0||ix>=n||iy<0||iy>=levels||iz<0||iz>=n)continue
      const k=ix+n*iy+row*iz
      weight[k]+=scale
      for(let q=0;q<3;q++)paint[k*3+q]+=col[i+q]*scale
    }
  })
  const density=new Float32Array(count)
  // The lake surface injects a blue-green return into the lower hemisphere.
  for(let z=0;z<n;z++)for(let x=0;x<n;x++){
    const px=minX+(x+.5)*cell,pz=minZ+(z+.5)*cell
    if(Math.abs(px)>10||Math.abs(pz+5)>10)continue
    const floor=surfaceAt(px,pz/Z_SCALE)
    for(let j=0;j<levels;j++){
      const y=minY+(j+.5)*cell,k=x+n*j+row*z,i=k*3
      const g=Math.min(1,Math.max(0,(floor+.10-y)/cell))
      const water=(y>-.19&&y<=0&&floor<0)?.19:0
      const turf=floor>.125
      const total=weight[k]+g+water+.001
      paint[i]=(paint[i]+g*(turf?.179:.56)+water*.026)/total
      paint[i+1]=(paint[i+1]+g*(turf?.412:.347)+water*.58)/total
      paint[i+2]=(paint[i+2]+g*(turf?.049:.158)+water*.62)/total
      cover[k]=Math.max(g,1-Math.exp(-weight[k]),water*.65)
      density[k]=Math.min(1,cover[k]+(y<0?.057:0))
    }
  }
  // Trace solar visibility from the top layer, interpolating transmittance
  // on the four neighbouring cells crossed by the inclined sun direction.
  const ox=sun.x/sun.y,oz=sun.z/sun.y
  const ax=Math.floor(ox),az=Math.floor(oz),u=ox-ax,v=oz-az
  const flux=new Float32Array(count),above=new Float32Array(count)
  const direct=new Float32Array(count*3)
  for(let y=levels-1;y>=0;y--)for(let z=0;z<n;z++)for(let x=0;x<n;x++){
    const k=x+y*n+z*row,l=k+ax+n+az*row
    const incoming=y===levels-1||x+ax<0||x+ax>=n-1||z+az<0||z+az>=n-1?1:
      (1-v)*((1-u)*flux[l]+u*flux[l+1])+v*((1-u)*flux[l+row]+u*flux[l+row+1])
    const top=(y===levels-1||x===0||z===0||x===n-1||z===n-1)?1:
      .46*above[k+n]+.135*(above[k+n+1]+above[k+n-1]+above[k+n+row]+above[k+n-row])
    sky[k]=top
    light[k]=incoming
    above[k]=top*(1-density[k]*.85)
    flux[k]=incoming*(1-density[k])
    const lambert=cover[k]*(.21*top+.95*incoming)
    direct[k*3]=paint[k*3]*lambert
    direct[k*3+1]=paint[k*3+1]*lambert*.923
    direct[k*3+2]=paint[k*3+2]*lambert*.814
  }
  // Exchange radiance between the six faces. At an occupied cell the
  // incoming energy is tinted and reflected. Empty cells transmit it.
  let a=direct.slice(),b=new Float32Array(a.length)
  for(let pass=0;pass<8;pass++){
    for(let z=1;z<n-1;z++)for(let y=1;y<levels-1;y++){
      const lo=z*row+y*n+1,hi=lo+n-2
      for(let k=lo;k<hi;k++){
        const absorption=1-density[k]
        for(let c=0;c<3;c++){
          const j=k*3+c
          const sum=a[j-3]+a[j+3]+a[j-n*3]+a[j+n*3]+a[j-row*3]+a[j+row*3]
          b[j]=direct[j]+sum*(absorption*.159+cover[k]*paint[j]*.093)
        }
      }
    }
    const swap=a;a=b;b=swap
  }
  const data=new Uint8Array(count*4)
  for(let k=0;k<count;k++){
    for(let j=0;j<3;j++)data[k*4+j]=Math.round(255*Math.min(1,a[k*3+j]*1.78))
    data[k*4+3]=Math.round(255*(.68*sky[k]+.32*light[k]))
  }
  const texture=new T.Data3DTexture(data,n,levels,n)
  texture.format=T.RGBAFormat
  texture.minFilter=texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  texture.name='湖洲 · 间接光与天空可见度'
  return texture
}
