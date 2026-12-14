import {ShaderMaterial} from '@babylonjs/core/Materials/shaderMaterial'
import type {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {CreateDisc} from '@babylonjs/core/Meshes/Builders/discBuilder'
import type {Scene} from '@babylonjs/core/scene'

export function createGateSurface(scene:Scene,root:TransformNode){
  const disc=CreateDisc('Gate surface',{radius:40,tessellation:48},scene)
  disc.parent=root
  const material=new ShaderMaterial('Gate energy',scene,{
    vertexSource:`precision highp float;
    attribute vec3 position;
    uniform mat4 worldViewProjection;
    varying vec2 point;
    void main(){
      point=position.xy/40.;
      gl_Position=worldViewProjection*vec4(position,1.);
    }`,
    fragmentSource:`precision highp float;
    varying vec2 point;
    uniform float time,contact;
    void main(){
      float r=length(point);
      float angle=2.8*r-.65*time;
      float c=cos(angle),s=sin(angle);
      vec2 p=mat2(c,s,-s,c)*point*7.;

      // Warp each wave by the last to break up the concentric ripples.
      float flow=0.,scale=.55;
      for(int i=0;i<5;i++){
        vec2 wave=sin(p+vec2(time*1.7,-time*2.1)+flow*3.);
        flow+=scale*wave.x*wave.y;
        p=mat2(1.7,1.3,-1.3,1.7)*p+wave.yx;
        scale*=.55;
      }
      float d=r+.095*flow;
      float ripple=.5+.5*cos(d*49.+time*9.);
      float crest=pow(ripple,8.);
      float rim=exp(-10.*abs(r-.97));
      vec3 color=mix(vec3(.016,.039,.18),vec3(.035,.39,.78),.52+flow*.47);
      color+=vec3(.01,.47,.54)*(.15*ripple+crest*.48+rim);
      color+=vec3(.39,.92,1.)*rim*(.6+flow+rim*rim);

      // The wave converges on the hull, then spreads across the receiving gate.
      float pulse=exp(-contact*contact*44.);
      float front=exp(-32.*abs(d-abs(contact)*1.8));
      color+=vec3(.56,1.,1.)*(front+2.2*pulse*exp(-r*r*16.));
      gl_FragColor=vec4(color,1.);
    }`
  },{attributes:['position'],uniforms:['worldViewProjection','time','contact']})
  material.backFaceCulling=false
  disc.material=material
  disc.isPickable=false
  return (time:number,contact=2)=>{
    material.setFloat('time',time)
    material.setFloat('contact',contact)
  }
}
