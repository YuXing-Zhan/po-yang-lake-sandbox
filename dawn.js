import * as T from 'three'

// A painted gobo on a horizontal plane. Project the very same openings onto
// the lake, the animal meshes and every sample of the aerial light volume.
// R is wide soft direct light, G the larger apertures, B cloud texture,
// A the narrow, irregular openings nested inside some of the larger ones.
// The field is computed once, not evaluated for each step of the ray march.
export function cloudPlate(){
  const n=512, data=new Uint8Array(n*n*4)
  const {abs,exp,sin,cos,min,max}=Math
  const fall=(x,w)=>exp(-x*x/(w*w))
  // Sunlit gaps projected onto the water plane. Both axes have finite
  // support so the light resolves into shafts when viewed along either bank.
  const gaps=[
    [-5.62,-1.38,.88,1.23,.93],[-4.23,-2.05,.32,.76,.74],
    [-2.09,-4.64,.74,1.56,1.0],[-1.04,-3.36,.24,.92,.78],
    [-.21,.48,.54,1.03,.74],[1.84,1.66,1.06,.71,1.02],
    [3.48,.76,.31,1.04,.74],[4.95,-3.91,1.08,.65,.94],
    [6.68,-4.46,.56,.37,.79],[7.46,-7.43,.75,1.18,.92],
    [1.32,-8.06,1.36,.79,.97],[.06,-9.11,.62,.28,.91],
    [3.17,-10.92,.66,.81,.87],[3.95,-11.74,.97,.34,.74],
    [-3.17,-10.89,1.07,1.62,1.01],[-4.73,-10.48,.57,.87,.87],
    [-6.95,-6.24,.98,1.26,.91],[-7.57,-4.23,.75,.35,.67],
    [-1.78,-13.28,.58,.98,.92],[.49,-12.78,.37,.91,.78],
    [9.49,-11.93,1.14,.86,.83],[9.16,-1.52,1.31,.56,.71],
    [7.37,2.62,1.16,.73,.92],[9.52,1.92,.53,1.24,.61],
    [1.74,-5.06,.84,.37,.86],[-6.71,-12.96,1.19,.69,.96]
  ]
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
      const qx=x+.12*r+.034*cos(3.3*z+1.8*x),qz=z+.19*feather+.028*sin(5.1*x-2.7*z)
      let veil=0,slits=0
      for(let p=0;p<gaps.length;p++){
        const g=gaps[p],dx=(qx-g[0])/g[2]
        if(abs(dx)>2.46)continue
        const dz=(qz-g[1])/g[3],d=dx*dx+dz*dz
        if(d>=6.05)continue
        const weight=g[4]*exp(-d)
        veil+=weight
        const cross=dx*(p%2?.89:.65)-dz*(p%2?.46:.76)+.077*r
        const ribs=fall(cross+.23,.265)+.61*fall(cross-.41,.112)+.42*fall(cross+.73,.118)
        slits+=weight*ribs
      }
      const broken=.84+.16*cos(7.4*x+3.26*z+1.65*r)+.12*sin(8.91*z-4.05*x+feather)
      light=min(1,light*.88+.018+.56*veil+.86*slits)
      const k=(j*n+i)*4
      data[k]=Math.round(255*light)
      data[k+1]=Math.round(255*min(1,veil*broken*(.83+.17*light)))
      data[k+2]=Math.round(255*min(1,max(0,.51+.32*feather)))
      data[k+3]=Math.round(255*min(1,slits))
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
vec4 skyGaps(vec3 point){
  vec2 plate=point.xz-point.y*solar.xz/solar.y;
  return textureLod(openings,(plate+vec2(18.,24.)+cloudShift)/44.,0.);
}
vec3 cloudAt(vec3 point){
  return skyGaps(point).rgb;
}
float clearSun(vec3 p){
  vec3 m=cloudAt(p);
  return .051+.949*m.r;
}
`
