import * as T from 'three'

// Small tile of smooth, continuous density. The two horizontal axes are
// stretched in world space, like ribbons of fog settling along a river.
// A private seed keeps the plant distribution unchanged across reloads.
export function mistField(){
  const nx=96,ny=40,nz=96
  const sum=new Float32Array(nx*ny*nz)
  let state=5346201
  function sample(){
    state=(Math.imul(1664525,state)+1013904223)>>>0
    return state/4294967296
  }
  function axis(len,n,stride){
    return Array.from({length:len},(_,i)=>{
      const t=(i+.5)*n/len,a=Math.floor(t),u=t-a
      return [a*stride,((a+1)%n)*stride,u*u*(3-2*u)]
    })
  }
  for(const [w,h,d,weight] of [[4,3,5,.51],[9,6,11,.255],[17,10,18,.15],[34,18,37,.085]]){
    const p=Float32Array.from({length:w*h*d},sample)
    const X=axis(nx,w,1),Y=axis(ny,h,w),Z=axis(nz,d,w*h)
    let k=0
    for(const [a,b,t] of Z)for(const [i,j,u] of Y){
      const c=a+i,e=a+j,f=b+i,g=b+j
      const ct=(1-t)*(1-u),et=(1-t)*u,ft=t*(1-u),gt=t*u
      for(let x=0;x<nx;x++){
        const [l,r,v]=X[x]
        const s=p[c+l]*ct+p[e+l]*et+p[f+l]*ft+p[g+l]*gt
        const q=p[c+r]*ct+p[e+r]*et+p[f+r]*ft+p[g+r]*gt
        sum[k++]+=weight*(s+(q-s)*v)
      }
    }
  }
  const bytes=Uint8Array.from(sum,v=>Math.round(Math.max(0,Math.min(1,(v-.5)*1.44+.5))*255))
  const map=new T.Data3DTexture(bytes,nx,ny,nz)
  map.name='晨雾 · 贴水流岚'
  map.format=T.RedFormat
  map.wrapS=map.wrapT=map.wrapR=T.RepeatWrapping
  map.minFilter=map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}
