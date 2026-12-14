import {Scene} from '@babylonjs/core/scene'
import {ShaderMaterial} from '@babylonjs/core/Materials/shaderMaterial'
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder'
import type {World} from './world/world.ts'

export function sky(scene:Scene,world?:World){
  const box=CreateBox('sky',{size:4000},scene)
  box.infiniteDistance=true
  const material=new ShaderMaterial('vesper',scene,{
    vertexSource:`precision highp float;
    attribute vec3 position;
    uniform mat4 worldViewProjection;
    varying vec3 ray;
    void main(){ray=position;gl_Position=worldViewProjection*vec4(position,1.);}`,
    fragmentSource:`precision highp float;
    uniform vec3 tint;
    uniform float phase;
    varying vec3 ray;
    float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    float fb(vec2 p){
      float a=.5,s=0.;
      for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(1.7,-1.2,1.2,1.7)*p+13.;a*=.5;}
      return s;
    }
    void main(){
      vec3 r=normalize(ray);
      vec2 uv=vec2(atan(r.x,r.z),asin(r.y));
      float n=fb(uv*4.+3.+phase);
      float dust=fb(uv*8.+n*2.);
      float band=exp(-4.*abs(uv.y-.36*uv.x+.6*n-.32));
      vec3 col=vec3(.008,.015,.048)+vec3(.08,.14,.26)*dust*dust;
      col+=band*pow(dust,3.)*mix(vec3(.12,.78,1.55),vec3(1.58,.41,.83),smoothstep(.15,.82,n));
      for(int i=0;i<2;i++){
        vec2 st=uv*(i==0?155.:380.)+phase;
        float h=hash(floor(st));
        float d=length(fract(st)-.5);
        col+=vec3(.8,.92,1.)*pow(h,32.)*(exp(-d*d*50.)+0.12*exp(-d*d*7.));
      }
      vec3 center=normalize(vec3(-.64+1.5*sin(phase),.15+.56*sin(phase*2.),1.));
      vec3 delta=r*dot(r,center)-center;
      float radius=.369-.08*(1.-cos(phase));
      float d=length(delta)/radius;
      if(dot(r,center)>0.){
        col+=vec3(.16,.53,1.)*(exp(-abs(d-1.)*19.)*.58+exp(-abs(d-1.)*110.));
        if(d<1.){
          vec3 normal=normalize(delta/radius-r*sqrt(1.-d*d));
          // Sample one surface colour per triangular cell on the visible hemisphere.
          vec3 east=normalize(cross(vec3(0.,1.,0.),center));
          vec2 p=vec2(dot(normal,east),dot(normal,cross(center,east)));
          vec2 grid=vec2(p.x-p.y*.57735,p.y*1.1547)*14.;
          vec2 cell=floor(grid)+(1.+step(1.,fract(grid.x)+fract(grid.y)))/3.;
          vec2 uvCell=vec2(cell.x+.5*cell.y,cell.y*.866025)/14.;
          float h=noise(uvCell*4.+9.+phase)+.24*hash(cell);
          vec3 ocean=mix(vec3(.04,.21,.52),vec3(.04,.77,.82),smoothstep(.35,.8,h));
          vec3 surface=mix(ocean,vec3(.81,1.,.96),smoothstep(.82,.99,h));
          float light=max(0.,dot(uvCell,vec2(.82,.54))+.22);
          col=vec3(.022,.038,.105)+surface*light+vec3(.18,.75,1.)*pow(d,9.)*(light+.16)+vec3(.65,.94,1.)*pow(d,70.);
        }
      }
      gl_FragColor=vec4(col*tint,1.);
    }`
  },{attributes:['position'],uniforms:['worldViewProjection','tint','phase']})
  const palettes=[
    [1,1,1],[2.5,.87,.52],[.82,1.35,1.08],[1.7,.67,1.1],
    [1.08,1.4,.74],[1.85,1.05,.74],[.85,.88,1.4]
  ]
  let system=-1
  scene.onBeforeRenderObservable.add(()=>{
    const index=world?Math.max(0,world.galaxy.indexOf(world.system)):0
    if(index===system)return
    system=index
    const [r,g,b]=palettes[index]??palettes[0]
    material.setColor3('tint',{r,g,b})
    material.setFloat('phase',index*1.35)
  })
  material.backFaceCulling=false
  material.disableDepthWrite=true
  box.material=material
}
