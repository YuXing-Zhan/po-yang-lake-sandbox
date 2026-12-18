// Local coordinates of the floodplain. The broad wind front travels first,
// a weaker ripple follows it. Soft shoots lag, rooted culms stay anchored.
export const breezeField=`
vec3 flexPlant(vec3 p,float bend,float t,float gust) {
  if(bend==0.)return p;
  float w=2.*t-.83*p.x-.47*p.z;
  float lag=.82*abs(bend)+.18*p.y;
  float eddy=.21*sin(4.*t-1.69*p.x+1.22*p.z-lag);
  float flutter=.064*sin(7.*t-4.6*p.x+1.8*p.y-3.*p.z-2.8*lag);
  float a=.11+(.112+.106*gust)*sin(w-lag)+gust*(eddy+flutter);
  float b=.081*cos(w+.73+.61*p.z-lag)+.039*gust*cos(5.*t+p.x-p.z-lag);
  vec3 air=vec3(a,-.37*(a*a+b*b),b);
  if(p.y<.05){
    float f=t*2.+1.46*p.y+.8*p.x+1.4*p.z;
    vec3 drift=vec3(.096+.124*sin(f)+.031*cos(3.*t-p.z),-.018+.013*cos(f),.042*sin(f+.79));
    air=mix(drift,air,smoothstep(-.18,.05,p.y));
  }
  return p+bend*air;
}
`
