import * as T from 'three'
import {uniforms} from './land.js'
import {illumination,portable} from './lights.js'

// Linear scene and true view depth feed an orthographic single-scattering
// pass. Integrate only the interval between the eye and the visible geometry.
// Each sample sees the same occluders as the direct sun, including the eaves.
const fullscreen=`
  varying vec2 st;
  void main(){st=uv;gl_Position=vec4(position.xy,.0,1.);}
`
function screenPass(material){
  material.depthWrite=material.depthTest=false
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),material)
  quad.frustumCulled=false
  return quad
}
export function sunlightVolume(renderer){
  const depth=new T.DepthTexture(2,2,T.UnsignedIntType)
  const physical=new T.WebGLRenderTarget(2,2,{depthTexture:depth,samples:portable?0:Math.min(4,renderer.capabilities.maxSamples)})
  const air=new T.WebGLRenderTarget(2,2,{depthBuffer:false})
  const inverse={value:new T.Matrix4()},pixel={value:new T.Vector2()}
  const scatter=screenPass(new T.ShaderMaterial({
    uniforms:{...illumination,inversePV:inverse,distances:{value:depth}},
    vertexShader:fullscreen,
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D distances;
      uniform highp sampler2DShadow sunDepth;
      uniform mat4 sunProj,inversePV;
      uniform vec3 solar;
      uniform float breeze;
      vec3 unproject(vec2 uv,float z){return (inversePV*vec4(uv*2.-1.,z*2.-1.,1.)).xyz;}
      void main(){
        float z=texture2D(distances,st).r;
        vec3 near=unproject(st,0.),surface=unproject(st,z);
        vec3 ray=surface-near;
        float endD=length(ray);
        vec3 dir=ray/max(.001,endD);
        vec3 inv=1./(dir+vec3(.0000001));
        vec3 a=(vec3(-12.,.008,-16.5)-near)*inv;
        vec3 b=(vec3(10.75,7.4,5.1)-near)*inv;
        vec3 lo=min(a,b),hi=max(a,b);
        float l=max(0.,max(max(lo.x,lo.y),lo.z));
        float h=min(endD,min(min(hi.x,hi.y),hi.z));
        if(h<=l){gl_FragColor=vec4(0.);return;}
        const int N=${portable?13:24};
        float stepD=(h-l)/float(N);
        float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        vec3 p=near+dir*(l+stepD*(.29+.42*jitter));
        float lum=0.,soft=0.;
        #pragma unroll_loop_start
        for ( int i = 0; i < ${portable?13:24}; i ++ ) {
         {
          vec3 sc=(sunProj*vec4(p,1.)).xyz*.5+.5;
          float sun=textureLod(sunDepth,sc-vec3(0.,0.,.00013),0.);
          vec2 q=p.xz-solar.xz*(p.y/solar.y);
          float swathe=q.x-q.y*.584+.061*sin(q.y*.61+breeze)+.21*sin(q.x*.86-q.y*.53);
          float opening=.48+.31*sin(swathe*2.14+.36*cos(breeze))+.25*cos(swathe*3.31+.31*sin(breeze)+1.27*sin(swathe*.86));
          float blade=smoothstep(.62,1.02,opening);
          float gaps=.62+.38*sin(9.6*swathe+.3*cos(breeze));
          float hem=(1.-smoothstep(3.4,7.4,p.y))*smoothstep(.0,.36,p.y);
          hem*=1.-smoothstep(8.9,11.8,abs(p.x));
          hem*=1.-smoothstep(8.7,10.4,abs(p.z+5.2));
          hem*=1.-.74*smoothstep(2.,5.2,p.y);
          float pollen=.84+.16*cos(1.73*p.z+.72*p.x+breeze);
          float cloud=.68+.32*cos(.43*q.y-.19*q.x-.71*sin(breeze));
          float light=hem*pollen*cloud*stepD;
          lum+=light*sun*(.0026+.061*blade*(.31+.69*gaps));
          soft+=light*(1.-sun)*.014;
          p+=dir*stepD;
         }
        }
        #pragma unroll_loop_end
        float phase=.79+.41*max(.0,dot(dir,solar));
        gl_FragColor=vec4(lum*phase*min(1.,6.6/(h-l)),soft,0.,1.);
      }`
  }))
  const finish=screenPass(new T.ShaderMaterial({
    uniforms:{frame:{value:physical.texture},veil:{value:air.texture},pixel,
      wake:uniforms.wake,clockSec:uniforms.clockSec},
    // The small impulse of forward scattering over a disturbed patch of
    // water is projected from the actual pick point, at every camera angle.
    vertexShader:`
      uniform vec3 wake;
      varying vec2 st;
      varying vec2 lakeDelta;
      void main(){
        st=uv;
        vec4 centre=projectionMatrix*viewMatrix*vec4(wake.x,.0,wake.y,1.);
        vec2 screenDelta=(position.xy-centre.xy)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
        lakeDelta=screenDelta/vec2(1.,max(.046,abs(viewMatrix[1][2])));
        gl_Position=vec4(position.xy,.0,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D frame,veil;
      uniform vec3 wake;
      uniform float clockSec;
      varying vec2 lakeDelta;
      uniform vec2 pixel;
      void main(){
        vec3 c=texture2D(frame,st).rgb;
        float seconds=clockSec-wake.z;
        if(seconds>.0&&seconds<2.65){
          float distanceToRing=length(lakeDelta)-1.04*seconds;
          float cloud=exp(-18.*distanceToRing*distanceToRing)*(1.-smoothstep(.08,2.65,seconds));
          float highlight=smoothstep(.33,.91,c.g)*smoothstep(-.08,.12,c.b-c.r);
          c+=vec3(.117,.104,.061)*cloud*highlight;
        }
        vec2 air=texture2D(veil,st).rg*.4;
        air+=texture2D(veil,st+pixel*vec2(1.2,.7)).rg*.15;
        air+=texture2D(veil,st-pixel*vec2(1.2,.7)).rg*.15;
        air+=texture2D(veil,st+pixel*vec2(-.7,1.2)).rg*.15;
        air+=texture2D(veil,st-pixel*vec2(-.7,1.2)).rg*.15;
        c=mix(c,vec3(.25,.53,.56),clamp(air.y*.57,0.,.31));
        float intensity=1.-exp(-air.x);
        c=c*(1.-intensity*.39)+vec3(1.08,.944,.56)*intensity;
        // Retain ivory in the highlights rather than clipping white feathers.
        vec3 excess=max(vec3(0.),c-.891);
        c=min(c,vec3(.891))+.109*excess/(excess+.109);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }))
  const screen=new T.OrthographicCamera(-1,1,1,-1,.1,2)
  screen.position.z=1
  return (scene,camera,capture)=>{
    const {width:w,height:h}=renderer.domElement
    const ratio=Math.min(portable?.38:.52,(portable?548:1034)/Math.max(w,h))
    const aw=Math.max(2,Math.round(w*ratio)),ah=Math.max(2,Math.round(h*ratio))
    physical.setSize(w,h);air.setSize(aw,ah)
    pixel.value.set(1/aw,1/ah)
    inverse.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
    renderer.setRenderTarget(physical)
    renderer.render(scene,camera)
    const stats=capture?{...renderer.info.render}:null
    renderer.setRenderTarget(air)
    renderer.render(scatter,screen)
    renderer.setRenderTarget(null)
    renderer.render(finish,camera)
    return stats
  }
}
