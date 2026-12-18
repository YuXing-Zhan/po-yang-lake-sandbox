// All optical distances below are in the model's world units, after the
// non-uniform scale of the diorama. The two viewing faces are clear cuts.
export const waterOptics=`
// Backtrack the light in the water, bending towards the normal. Water is
// treated as a plane for the direction, with finer waves breaking the light.
vec2 surfaceOrigin(vec3 p){
  vec2 lateral=solar.xz*.750;
  return p.xz-lateral*min(.0,p.y)*inversesqrt(1.-dot(lateral,lateral));
}
vec2 refractedLight(vec3 p){
  vec2 uv=surfaceOrigin(p);
  float t=breeze;
  vec2 q=vec2(uv.x+.39*uv.y,uv.y-.34*uv.x)*6.3;
  q+=.58*sin(q.yx*.82+vec2(t,-t))+.39*sin(q*1.41+vec2(t,-2.*t));
  float a=sin(q.x+t+.64*sin(.67*q.y-t));
  float b=cos(q.y-.63*sin(.7*q.x)+t);
  float c=sin(.63*q.x+.81*q.y+2.*t);
  float edge=min(abs(a+b*.83+.31*c),abs(b-.68*c+.44*a-.62));
  float power=.48+.27*sin(q.x*.39+.27*q.y+sin(q.y*.63)+t)+.23*cos(q.y*.68-t);
  float roll=1.-smoothstep(.02,.158,edge);
  float bloom=1.-smoothstep(.02,.41,edge);
  return vec2((.76*roll+.24*bloom)*power,power);
}
// Intersect the ray with the top and all four sides. Near the glass, animals
// stay clear, while the distant part of the bed falls away to a cooler teal.
float pathInWater(vec3 p,vec3 eye){
  vec2 side=mix(vec2(-10.,-15.),vec2(10.,5.),step(vec2(0.),eye.xz));
  vec2 d=(side-p.xz)*sign(eye.xz+vec2(.0000001))/max(abs(eye.xz),vec2(.00001));
  return max(.0,min(-p.y/max(.001,eye.y),min(d.x,d.y)));
}
vec3 submerged(vec3 paint,vec3 p,vec3 eye){
  float path=pathInWater(p,eye);
  vec3 transmit=exp(-vec3(.457,.257,.187)*path);
  vec3 deep=mix(vec3(.017,.245,.29),vec3(.004,.111,.167),smoothstep(.0,1.88,-p.y));
  return paint*transmit+deep*(1.-transmit);
}
`

export const lakeBrush=`
// Two long travelling waves interleave with small capillary crests in their
// lee. xy are slopes, z is an irregular pen stroke, w is the wind exposure.
vec4 ripples(vec2 uv,float time){
  vec2 q=uv;
  uv+=.114*vec2(sin(q.y*1.82-.76*q.x+time),cos(q.x*2.37+.52*q.y-time));
  float sweep=sin(uv.y*3.48+uv.x*.72-2.*time+.55*sin(uv.x*2.+time));
  float a=uv.y*16.1+uv.x*3.14+1.87*sweep+time*2.+1.71*sin(uv.x*2.17-time);
  float b=uv.y*18.13-uv.x*8.29+time*3.+1.34*sin(uv.x*2.85+uv.y*4.97+time);
  float c=uv.y*36.7+uv.x*8.1+time*5.+2.19*cos(uv.x*3.31-uv.y*4.26-time);
  vec2 tilt=vec2(.54*cos(a)-.46*cos(b)+.28*sin(uv.x*6.27-uv.y*3.08-time),
                  cos(a)+.56*cos(b)+.24*cos(c));
  float mark=.46*sin(a)+.35*sin(b)+.19*sin(c);
  float wind=.52+.28*sin(uv.y*2.41-uv.x*1.24+sin(uv.x+time))+.19*cos(uv.x*2.+uv.y*2.-time);
  float shell=.5+.5*cos(uv.y*3.98+uv.x+.62*sin(q.y*.57-time));
  return vec4(tilt*(.53+.47*shell),mark,wind);
}
// A ripple marks the edge of a displaced patch of water. The dark side and
// incomplete warm crest give each wave a volume, including at grazing angles.
vec3 wavelet(vec2 delta,float radius,float width,float age,float t){
  float d=length(delta);
  vec2 radial=delta/max(.001,d);
  float s=d-radius+.009*sin(13.*delta.x+6.*delta.y+2.*t)+.006*sin(21.*delta.y-t);
  float breakup=.61+.20*sin(18.6*delta.x-3.16*delta.y+t)+.19*cos(13.3*delta.y+2.*t);
  float facing=dot(radial,normalize(vec2(-.81,-.52)));
  float fade=smoothstep(.0,.087,age)*(1.-smoothstep(.47,2.61,age));
  float top=(1.-smoothstep(.0,width,abs(s)))*(.74-.26*facing);
  float trough=1.-smoothstep(.0,width*1.71,abs(s+width*1.22));
  return vec3(top,trough,sin(s*31.)*exp(-s*s*41.))*breakup*fade;
}
`
