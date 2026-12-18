import {lakeWind} from './wind.js'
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

// The advecting waves are evaluated in model metres on both faces of the
// cut, the floating leaves and the reflecting surface. h, dh/dx, dh/dz
// all come from the same phase. Frequencies wrap over the studio loop.
export const swell=`
    ${lakeWind}
    uniform vec3 impulses[3],bill,drip;
    uniform vec4 splashes[4],feet[4],dipMarks[5];
    vec3 carrier(vec2 p,vec2 k,float phase,float height){
      float u=dot(p,k)+phase;
      return height*vec3(sin(u),k*cos(u));
    }
    vec4 windWaves(vec2 p,float t){
      float windFront=sin(dot(p,vec2(.673,-.847))-.69*sin(t))+
                .64*cos(dot(p,vec2(1.075,.377))-t+.31*sin(1.76*p.y-t));
      float windAmount=.32*smoothstep(-.95,1.24,windFront)+.68*windAt(p,.0,t-.19);
      // A long swell and a crossing train of shorter wind waves. Almost
      // flat pools remain between the rippled patches.
      vec3 slow=carrier(p,vec2(1.78,3.133),.68-2.*t,.0051)
               +carrier(p,vec2(4.56,.752),2.96-2.*t,.00337)
               +carrier(p,vec2(.43,6.83),1.18-3.*t,.00198);
      vec3 fine=carrier(p,vec2(6.223,8.04),2.67-4.*t,.00138)
               +carrier(p,vec2(-2.9,12.34),3.06-4.*t,.00117)
               +carrier(p,vec2(11.43,10.06),.24-5.*t,.00081)
               +carrier(p,vec2(4.61,20.52),4.62-6.*t,.00067);
      // The shortest components stay below the mesh's displacement threshold
      // but catch little strokes of light as a group crosses an opening.
      fine+=carrier(p,vec2(11.43,27.41),1.91-7.*t,.00032)
           +carrier(p,vec2(-2.14,32.82),3.41-7.*t,.00019);
      vec3 wave=slow*(.54+.47*windAmount)+fine*(.23+.77*windAmount);
      return vec4(wave,windAmount);
    }
    // Radial displacements and slopes are evaluated together, with a flat
    // centre and a faster leading wave. Width grows with distance.
    vec2 disturbance(float d,float age,float speed,float size){
      float travel=age*speed;
      float radius=travel+.042*sqrt(max(.0,travel));
      float width=size*.87+.035*radius;
      float front=(d-radius)/width;
      float tail=(d-radius*.82+size*1.47)/(width*1.21);
      float ahead=exp(-front*front);
      float behind=exp(-tail*tail);
      float fade=smoothstep(.0,.122,age)*(1.-smoothstep(.08,2.67,age))
        *smoothstep(.0,size*1.66,d);
      float lift=(ahead-.477*behind)*.0086;
      float grad=(-front*ahead+.394*tail*behind)*.0172/width;
      return vec2(lift,grad)*fade;
    }
    float ringLift(vec2 xz,vec3 mark,float speed,float width,float force){
      if(mark.z<=.0||mark.z>=2.67||force<.001)return .0;
      vec2 d=xz-mark.xy;
      float reach=mark.z*speed+.53;
      if(dot(d,d)>reach*reach)return .0;
      return disturbance(length(d),mark.z,speed,width).x*force;
    }
    float wave(vec2 p){
      vec2 xz=p*vec2(1.,1.369863);
      float y=windWaves(xz,clockSec*.62831853).x;
      for(int i=0;i<3;i++){
        vec3 tap=impulses[i];
        float age=clockSec-tap.z;
        if(age>.0&&age<2.67)y+=disturbance(length(xz-tap.xy),age,.96,.063).x;
      }
      for(int i=0;i<4;i++){
        vec4 s=splashes[i];
        y+=ringLift(xz,s.xyz,.689,.049,s.w);
        y+=ringLift(xz,feet[i].xyz,.327,.038,.288);
      }
      for(int j=0;j<5;j++){
        vec4 d=dipMarks[j];
        y+=ringLift(xz,d.xyz,j<2?.358:.277,.034,d.w);
      }
      y+=ringLift(xz,bill,.444,.047,.82)+ringLift(xz,drip,.332,.04,.39);
      return y;
    }
`

export const lakeBrush=`
    // Slopes bend both the reflections and the highlights. Only the slope
    // turned into the light receives a broken trace of creamy reflected sky.
    void ripple(inout vec2 grad,inout float shine,inout float low,vec2 delta,
                float age,float speed,float width,float strength,vec2 eye,float t){
      if(age<=.0||age>2.67||strength<.001)return;
      float d=length(delta);
      vec2 dir=delta/max(.001,d);
      vec2 wave=disturbance(d,age,speed,width);
      float a=dot(dir,vec2(.65,.76));
      float b=dot(dir,eye);
      float facets=.56+.25*sin(8.*delta.x-11.*delta.y-t)+.19*cos(13.*delta.x+7.*delta.y+t);
      float turn=.31+.53*a+.29*b;
      grad+=dir*(wave.y*strength);
      float light=(.34+.66*facets)*strength;
      shine+=light*(smoothstep(.014,.137,wave.y*turn)+.127*smoothstep(.007,.099,abs(wave.y)));
      low+=light*smoothstep(.009,.106,-wave.y*turn);
    }
`
