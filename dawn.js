import * as T from 'three'

// A painted gobo on a horizontal plane. Project the very same openings onto
// the lake, the animal meshes and every sample of the aerial light volume.
// R is wide soft direct light, G the fine broken edges of the bright shafts.
// The field is computed once, not evaluated for each step of the ray march.
export function cloudPlate(){
  const n=512, data=new Uint8Array(n*n*4)
  const {abs,exp,sin,cos,min,max}=Math
  const fall=(x,w)=>exp(-x*x/(w*w))
  for(let j=0;j<n;j++){
    const z=(j+.5)*44/n-24
    for(let i=0;i<n;i++){
      const x=(i+.5)*44/n-18
      const u=x-.41*z
      const r=sin(.51*z+.34*x)+.38*cos(1.41*z-.54*x)+.16*sin(3.72*x+.56*z)
      const w=u+.54*r+.14*sin(2.12*u-.32*z)
      // The shallow shelf, the willow and a pocket of light at the pavilion.
      const clearing=.98*fall(w-1.28,2.73)+.71*fall(w+4.72,1.98)+
        .81*fall(w-8.62,2.06)+.69*fall(w-13.56,1.65)+.49*fall(w+9.78,1.21)
      const feather=.49*sin(.57*z-.18*x)+.32*sin(.58*z+1.26*x)+.22*cos(x*1.97-1.45*z)+.13*cos(x*2.65+3.28*z)
      let light=max(.0,min(1,(clearing+.25*feather-.134)*1.57))
      light=light*light*(3-2*light)
      const b=x-.668*z+.072*r
      const veil=1.04*fall(b-.74,.254)+.92*fall(b-2.47,.135)+.59*fall(b-1.97,.072)+
         .60*fall(b+.14,.083)+.91*fall(b+3.18,.34)+.74*fall(b+2.62,.119)+
        .58*fall(b+5.93,.126)+.85*fall(b-8.13,.425)+.54*fall(b-7.47,.115)+.74*fall(b-12.79,.44)
      const broken=.76+.24*cos(8.5*b+.46*sin(z)+1.35*cos(3.21*b))
      const k=(j*n+i)*4
      data[k]=Math.round(255*light)
      data[k+1]=Math.round(255*min(1,veil*broken*(.66+.34*light)))
      data[k+2]=Math.round(255*min(1,max(0,.51+.32*feather)))
      data[k+3]=255
    }
  }
  const map=new T.DataTexture(data,n,n,T.RGBAFormat)
  map.name='云隙 · 晨光投影'
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

export const projectionGLSL=`
uniform sampler2D openings;
uniform vec2 cloudShift;
vec3 cloudAt(vec3 point){
  vec2 plate=point.xz-point.y*solar.xz/solar.y;
  return textureLod(openings,(plate+vec2(18.,24.)+cloudShift)/44.,0.).rgb;
}
float clearSun(vec3 p){
  vec3 m=cloudAt(p);
  return .095+.905*m.r;
}
`
