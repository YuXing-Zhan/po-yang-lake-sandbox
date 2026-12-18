// The same travelling front drives feathers, grasses, moving seed and
// surface roughness. Sample in world metres, t in radians per ten seconds.
// A higher twig sees the front slightly sooner than the water beneath it.
export function windAt(x,z,y,t){
  const front=t-.433*x-.258*z+.17*y+.31*Math.sin(.422*z-.17*x+.31)
  const q=.5+.5*Math.sin(front)
  return q*q*(3-2*q)
}
export const lakeWind=`
#ifndef WETLAND_WIND
#define WETLAND_WIND
float windAt(vec2 xz,float y,float t){
  float front=t-.433*xz.x-.258*xz.y+.17*y+.31*sin(.422*xz.y-.17*xz.x+.31);
  float q=.5+.5*sin(front);
  return q*q*(3.-2.*q);
}
#endif
`

// Plant positions have yet to be stretched by the wetland's model matrix.
// A submerged stem responds to a gentler, delayed underwater current.
export const breezeField=`
${lakeWind}
vec3 flexPlant(vec3 p,float bend,float t,float gust) {
  if(bend==0.)return p;
  vec2 xz=p.xz*vec2(1.,1.369863);
  float lag=.69*abs(bend)+.048*p.y;
  float w=2.*t-.866*xz.x-.516*xz.y-lag;
  float eddy=sin(4.*t-1.69*xz.x+1.22*xz.y-lag);
  float flutter=sin(7.*t-4.6*p.x+1.8*p.y-3.*xz.y-2.8*lag);
  float push=.039+gust*(.284+.061*eddy)+(.039+.065*gust)*sin(w);
  float side=.043*cos(w+.73+.61*xz.y)+(.01+.045*gust)*flutter;
  vec2 lean=vec2(.867,.498)*push+vec2(-.498,.867)*side;
  vec3 air=vec3(lean.x,-.38*dot(lean,lean),lean.y*.73);
  if(p.y<.05){
    float f=t*2.+1.46*p.y+.8*p.x+1.4*p.z;
    float flow=windAt(xz,.0,t-.63)*exp(min(.0,p.y));
    vec3 drift=vec3(.078+.097*sin(f)+.035*cos(3.*t-p.z),-.018+.013*cos(f),.042*sin(f+.79));
    drift.xz+=vec2(.081,.035)*flow;
    air=mix(drift,air,smoothstep(-.18,.05,p.y));
  }
  return p+bend*air;
}
`
