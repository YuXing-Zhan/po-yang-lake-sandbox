import * as T from 'three'
// A tile of overlapping, curved brushstrokes in three sizes. Stored in linear
// space with mipmaps so tiny tufts merge back into the meadow at a distance.
export function carpet(){
  const size=512,raw=new Uint8Array(size*size*4)
  raw.fill(127)
  let state=56182
  const r=()=>((state=state*16807%2147483647)/2147483647)
  for(let chan=0;chan<3;chan++){
    for(let j=0;j<[184,1380,7410][chan];j++){
      const x=r()*size,y=r()*size
      const long=[44,16,7][chan]*(.6+r()*.78),wide=long*(chan===2?.216:.39)
      const phi=-.63+.7*Math.sin(y*.036+x*.03)+.83*r()
      const a=Math.cos(phi),b=Math.sin(phi)
      const ink=255*r()
      for(let i=-Math.ceil(long);i<=long;i++)for(let k=-Math.ceil(long);k<=long;k++){
        const u=(a*i+b*k)/long,v=(b*i-a*k)/wide+.37*u*u
        const f=Math.min(1,(1-u*u-v*v)*2.8)
        if(f<=0)continue
        const n=4*((Math.floor(x+i)&511)+size*(Math.floor(y+k)&511))+chan
        raw[n]+=(ink-raw[n])*f*.86
      }
    }
  }
  const texture=new T.DataTexture(raw,size,size)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.magFilter=T.LinearFilter;texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}
