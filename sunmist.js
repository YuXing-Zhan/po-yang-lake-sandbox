import * as T from 'three'
import {waterOptics} from './waterlight.js'
import {mistField} from './morningFog.js'
import {projectionGLSL} from './dawn.js'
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
    uniforms:{...illumination,fogWeather:{value:mistField()},inversePV:inverse,distances:{value:depth},source:{value:physical.texture}},
    vertexShader:fullscreen,
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D distances,source,coverField;
      uniform highp sampler3D fogWeather;
      uniform highp sampler2DShadow sunDepth;
      uniform mat4 sunProj,inversePV;
      uniform vec3 solar;
      ${projectionGLSL}
      uniform float breeze;
      ${waterOptics}
      // Follow the portion of this camera ray that's actually inside the
      // water. A surface ripple splits the light before it reaches the fish.
      float waterColumn(vec3 hit,vec3 dir){
        if(hit.y>=-.005||hit.y< -2.67||abs(hit.x)>10.001||abs(hit.z+5.)>10.001)return 0.;
        float path=min(5.4,pathInWater(hit,-dir));
        if(path<.001)return 0.;
        float scale=path/${portable?'5.':'9.'};
        vec3 stepRay=dir*scale;
        vec3 p=hit-stepRay*.5;
        float flux=0.;
        #pragma unroll_loop_start
        for ( int i = 0; i < ${portable?5:9}; i ++ ) {
         {
          vec2 q=surfaceOrigin(p);
          vec3 sc=(sunProj*vec4(q.x,.024,q.y,1.)).xyz*.5+.5;
          float sun=textureLod(sunDepth,sc,0.);
          vec3 sky=cloudAt(vec3(q.x,.0,q.y));
          vec2 water=q*vec2(3.61,2.37);
          float crest=water.x+.38*water.y+.55*sin(1.64*water.y-breeze)+.41*cos(.78*water.x+breeze);
          float focus=.5+.5*cos(crest+.91*sin(2.21*crest+2.*breeze)+breeze);
          float lens=smoothstep(.69,1.,focus)*(.62+.38*sin(1.72*water.y+.482*water.x-breeze));
          float lit=(.34+.66*sky.r)*(.42+sky.b*.58);
          flux+=sun*lit*(.013+.178*lens+.091*sky.g)*exp(.68*p.y);
          p-=stepRay;
         }
        }
        #pragma unroll_loop_end
        return min(1.,flux*scale);
      }
      vec3 unproject(vec2 uv,float z){return (inversePV*vec4(uv*2.-1.,z*2.-1.,1.)).xyz;}
      void main(){
        float z=texture2D(distances,st).r;
        vec3 near=unproject(st,0.),surface=unproject(st,z);
        vec3 ray=surface-near;
        float endD=length(ray);
        vec3 dir=ray/max(.001,endD);
        float rays=waterColumn(surface,dir);
        vec3 inv=1./(dir+vec3(.0000001));
        vec3 a=(vec3(-12.,.008,-16.5)-near)*inv;
        vec3 b=(vec3(10.75,7.4,5.1)-near)*inv;
        vec3 lo=min(a,b),hi=max(a,b);
        float l=max(0.,max(max(lo.x,lo.y),lo.z));
        float h=min(endD,min(min(hi.x,hi.y),hi.z));
        if(h<=l){gl_FragColor=vec4(0.,0.,0.,rays);return;}
        // Accumulate optical depth from the eye to the first visible
        // surface, in world units. The low fog catches the sun through real
        // gaps in the trees, even when the camera turns away from the light.
        const int N=${portable?16:31};
        float stepD=(h-l)/float(N);
        float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        vec3 p=near+dir*(l+stepD*(.19+.62*jitter));
        float lum=0.,soft=0.,through=1.;
        float phase=.97+.107*max(.0,dot(dir,solar));
        float closeView=smoothstep(2.1,8.37,length(inversePV[1].xyz));
        float hazeScale=mix(.196,.505,closeView);
        vec2 drift=vec2(.83*cloudShift.x+.28*cloudShift.y,.49*cloudShift.y);
        vec3 flow=vec3(drift.x,.027*sin(breeze),drift.y);
        #pragma unroll_loop_start
        for ( int i = 0; i < ${portable?16:31}; i ++ ) {
         {
          vec3 sc=(sunProj*vec4(p,1.)).xyz*.5+.5;
          float sun=textureLod(sunDepth,sc-vec3(0.,0.,.00013),0.);
          vec4 cloud=skyGaps(p);
          float edge=(1.-smoothstep(7.22,10.52,abs(p.x)))*(1.-smoothstep(7.24,10.11,abs(p.z+5.)));
          float high=(1.-smoothstep(2.5,6.28,p.y));
          vec3 coord=(p-flow)*vec3(.047,.319,.052);
          float vapor=textureLod(fogWeather,coord,0.).r;
          float density=smoothstep(.265,.728,vapor);
          float ground=textureLod(coverField,(p.xz+vec2(10.,15.))*.05,0.).a*4.23-2.7;
          float bottom=max(.0,ground);
          float y=max(.0,p.y-.58*bottom);
          float blanket=1.-smoothstep(.064,.38+1.04*density,y);
          float basin=1.-smoothstep(.32,1.55,bottom);
          float low=blanket*(.034+.966*density*density)*(.48+.52*basin);
          // The two windows at the cut retain a clear view of the fish.
          low*=.23+.77*(1.-smoothstep(-2.24,3.81,p.z));
          // Narrow openings resolve within the broader pool of direct sun.
          // Give light over the far grove room to descend into the basin.
          float bank=1.-smoothstep(-8.,1.9,p.z);
          float shaft=(.078*cloud.g+.338*cloud.a)*(.59+.79*cloud.b)*(.52+.88*vapor);
          shaft*=.51+.49*bank;
          float warm=sun*(.204*low*(.32+.77*cloud.r)+high*(.0015+.0047*cloud.r+shaft));
          float cool=(.123*low+.0025*high)*(1.-.78*sun*cloud.r);
          float sigma=warm+cool;
          float lost=through*(1.-exp(-sigma*stepD*edge*hazeScale));
          float light=lost*warm/max(.00001,sigma);
          lum+=light;
          soft+=lost-light;
          through-=lost;
          p+=dir*stepD;
         }
        }
        #pragma unroll_loop_end
        // Pack the lit areas into the otherwise unused blue channel.
        vec3 rgb=texture2D(source,st).rgb;
        float lit=smoothstep(.55,.941,dot(rgb,vec3(.253,.689,.058)))*step(z,.999);
        gl_FragColor=vec4(min(1.,lum*phase),soft,lit,rays);
      }`
  }))
  const finish=screenPass(new T.ShaderMaterial({
    uniforms:{frame:{value:physical.texture},veil:{value:air.texture},geometryDepth:{value:depth},pixel,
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
      uniform sampler2D frame,veil,geometryDepth;
      uniform vec3 wake;
      uniform float clockSec;
      varying vec2 lakeDelta;
      uniform vec2 pixel;
      // Second differences reject tilted planes. Keep the coloured key line
      // mostly on the darker side of a silhouette, at a sub-pixel width.
      vec2 brokenEdge(float centre,vec2 offset){
        vec2 d=vec2(texture2D(geometryDepth,st+offset).r,texture2D(geometryDepth,st-offset).r)-centre;
        vec2 side=smoothstep(vec2(.00021),vec2(.00124),abs(d))*sign(d);
        float ridge=side.x+side.y;
        return vec2(max(.0,-ridge),max(.0,ridge));
      }
      float glow(vec2 d){
        return texture2D(veil,st+d*pixel).b+texture2D(veil,st-d*pixel).b;
      }
      void main(){
        vec3 c=texture2D(frame,st).rgb;
        float z=texture2D(geometryDepth,st).r;
        vec2 stepUV=.845/vec2(textureSize(frame,0));
        vec2 edges=brokenEdge(z,vec2(stepUV.x,.0))+brokenEdge(z,vec2(.0,stepUV.y));
        float lum=dot(c,vec3(.2126,.7152,.0722));
        float strength=mix(.74,1.,smoothstep(.25,.72,lum));
        c*=1.-vec3(.127,.096,.057)*min(edges.x+.66*edges.y,1.55)*strength;
        float seconds=clockSec-wake.z;
        if(seconds>.0&&seconds<2.65){
          float distanceToRing=length(lakeDelta)-.96*seconds-.042*sqrt(.96*seconds);
          float cloud=exp(-43.*distanceToRing*distanceToRing)*(1.-smoothstep(.08,2.65,seconds));
          float highlight=smoothstep(.33,.91,c.g)*smoothstep(-.08,.12,c.b-c.r);
          c+=vec3(.033,.043,.042)*cloud*highlight*step(z,.999);
        }
        vec3 layers=texture2D(veil,st).rga*.4;
        layers+=texture2D(veil,st+pixel*vec2(1.2,.7)).rga*.15;
        layers+=texture2D(veil,st-pixel*vec2(1.2,.7)).rga*.15;
        layers+=texture2D(veil,st+pixel*vec2(-.7,1.2)).rga*.15;
        layers+=texture2D(veil,st-pixel*vec2(-.7,1.2)).rga*.15;
        vec2 air=layers.xy;
        c=mix(c,vec3(.43,.947,.767),layers.z*.84);
        // Sun-facing vapour catches pearl-white daylight, while the shaded
        // pockets retain cool sage. No tint outside the actual air volume.
        float thickness=min(.91,air.x+air.y);
        c=c*(1.-thickness*.90)+vec3(.93,.999,.973)*air.x+vec3(.313,.501,.558)*air.y;
        // A very soft bloom on actual bright petals, water and ivory only.
        float halo=glow(vec2(1.49,.71))+glow(vec2(-.71,1.49));
        halo+=.64*(glow(vec2(3.68,-1.26))+glow(vec2(1.26,3.68)));
        halo+=.38*(glow(vec2(1.99,6.77))+glow(vec2(6.77,-1.99)));
        c+=vec3(.952,1.,.983)*(.0146*halo)*(1.-smoothstep(.21,.91,lum));
        // Clear cool shadows and a neutral paper white. Leave the reds in the
        // beaks clean even where a shaft passes right in front of the birds.
        float luma=dot(c,vec3(.2126,.7152,.0722));
        float tone=smoothstep(.07,.82,luma);
        c=mix(vec3(luma),c,1.068-.088*tone);
        c*=mix(vec3(.862,.913,.968),vec3(1.018,1.044,1.037),smoothstep(.0,.57,luma));
        c+=vec3(.002,.006,.012)*(1.-smoothstep(.0,.166,luma));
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
