import * as T from 'three'
import {rand,seedShapes,tau,surfaceAt,Z_SCALE,uniforms,waveGLSL} from './land.js'
import {waterOptics} from './waterlight.js'
import {projectionGLSL} from './dawn.js'

// A few angular catches of light break the larger strokes. Their world-space
// positions sit on the real water line, so banks and animals naturally occlude
// them. The sun depth map eliminates glints under trees and the pavilion.
export function flecks(scene){
  seedShapes(81991)
  const spots=[],params=[]
  for(let i=0;i<361;i++){
    const x=rand()*19.78-9.89,z=rand()*14.34-10.82
    if(surfaceAt(x,z)>-.202)continue
    const bright=rand()**2
    spots.push(x,.0,z*Z_SCALE)
    params.push(rand()*tau,1+Math.floor(rand()*3),.066+bright*.107,rand())
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(spots,3))
  geometry.setAttribute('params',new T.Float32BufferAttribute(params,4))
  const height={value:720}
  const mat=new T.ShaderMaterial({
    uniforms:{...uniforms,pixelHeight:height},transparent:true,
    depthTest:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec4 params;
      uniform float clockSec,pixelHeight;
      uniform vec3 solar;
      uniform mat4 sunProj;
      varying vec3 shadowTest;
      varying float gain,wide;
      ${projectionGLSL}
      ${waveGLSL}
      void main(){
        float a=clockSec*.62831853;
        float pulse=.5+.5*cos(a*params.y+params.x+sin(a+params.x)*.58);
        float glint=pow(pulse,34.);
        vec3 p=position;
        p.x+=.037*sin(a+params.x);
        p.z+=.043*cos(a*2.+params.x);
        p.y=wave(p.xz*vec2(1.,.73))+.009;
        shadowTest=(sunProj*vec4(p.x,.043,p.z,1.)).xyz*.5+.5;
        float light=clearSun(p);
        vec3 eye=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
        float aligned=max(.0,dot(eye,reflect(-solar,vec3(.0,1.,.0))));
        gain=glint*light*(.23+.465*aligned)*smoothstep(.018,.29,eye.y);
        wide=params.w;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        gl_PointSize=clamp(.5*pixelHeight*projectionMatrix[1][1]*params.z*(.42+.91*glint),1.45,48.);
      }`,
    fragmentShader:`
      uniform highp sampler2DShadow sunDepth;
      varying vec3 shadowTest;
      varying float gain,wide;
      void main(){
        vec2 q=abs(gl_PointCoord-.5)*2.;
        float aura=exp(-5.82*dot(q,q));
        vec2 side=q*vec2(.93,1.41-.55*wide);
        float star=1.-smoothstep(.42,1.02,sqrt(side.x*.84)+sqrt(side.y*1.49));
        float spark=1.-smoothstep(.031,.13,length(q*vec2(.64,1.8)));
        gl_FragColor=vec4(1.,.94,.68,texture(sunDepth,shadowTest)*min(1.,gain*(.241*aura+star+.42*spark)));
      }`
  })
  const lights=new T.Points(geometry,mat)
  lights.name='浅湾 · 碎金'
  lights.onBeforeRender=r=>{height.value=r.domElement.height}
  lights.renderOrder=7
  scene.add(lights)
  suspension(scene,height)
}

// Silt suspended inside the two clear sections. Its movement is independent
// of camera motion and the specks are only conspicuous in a shaft of light.
function suspension(scene,height){
  const p=[],seed=[]
  for(let i=0;i<684;i++){
    const front=i<413
    const x=front?rand()*19.62-9.81:5.6+rand()*4.26
    const z=front?3.34+rand()*1.5:-2.87+rand()*5.89
    const y=-.16-rand()*1.89
    if(surfaceAt(x,z/Z_SCALE)>y-.174)continue
    p.push(x,y,z)
    seed.push(rand()*tau,rand(),rand())
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('seed',new T.Float32BufferAttribute(seed,3))
  const obj=new T.Points(g,new T.ShaderMaterial({
    uniforms:{...uniforms,pixelHeight:height},
    transparent:true,depthWrite:false,
    vertexShader:`
      uniform vec3 solar;
      uniform float breeze,pixelHeight;
      attribute vec3 seed;
      varying float alpha;
      ${projectionGLSL}
      ${waterOptics}
      void main(){
        vec3 p=position;
        p.x+=.152*sin(breeze+seed.x)+.038*cos(2.*breeze+1.15*p.z);
        p.y+=.068*cos(breeze+seed.x+p.z*1.28)+.028*sin(2.*breeze+p.x);
        p.z+=.071*cos(2.*breeze+seed.x);
        vec2 q=surfaceOrigin(p);
        vec3 light=cloudAt(vec3(q.x,.0,q.y));
        float field=.14+.29*light.r+.64*light.g;
        float wet=1.-smoothstep(.06,.58,abs(viewMatrix[1][2]));
        alpha=(.13+.57*seed.y)*field*(.67+.32*cos(seed.x+2.*breeze))*(.41+.59*wet);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        gl_PointSize=clamp(pixelHeight*projectionMatrix[1][1]*(.004+.011*seed.z),1.1,6.);
      }`,
    fragmentShader:`
      varying float alpha;
      void main(){
        vec2 d=2.*gl_PointCoord-1.;
        float soft=1.-smoothstep(.09,.91,dot(d,d));
        gl_FragColor=vec4(.853,1.,.786,alpha*soft);
      }`
  }))
  obj.name='水下 · 微光浮尘'
  obj.renderOrder=2
  scene.add(obj)
}
