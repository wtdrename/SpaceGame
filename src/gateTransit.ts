import {Quaternion as Q,Vector3 as V} from '@babylonjs/core/Maths/math.vector'
import {ShaderMaterial} from '@babylonjs/core/Materials/shaderMaterial'
import {Constants} from '@babylonjs/core/Engines/constants'
import {CreateRibbon} from '@babylonjs/core/Meshes/Builders/ribbonBuilder'
import type {FreeCamera} from '@babylonjs/core/Cameras/freeCamera'
import type {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import type {Scene} from '@babylonjs/core/scene'
import {gateFacing} from './world/galaxy.ts'
import type {Entity} from './world/world.ts'

export const approachTime=1.35, exitTime=1.15
const segments=16

function facing({x,y,z}:V){
  return Q.RotationYawPitchRoll(Math.atan2(x,z),-Math.atan2(y,Math.hypot(x,z)),0)
}

function createWake(scene:Scene){
  const glow=new ShaderMaterial('Ion wake',scene,{
    vertexSource:`attribute vec3 position;
    attribute vec2 uv;
    uniform mat4 worldViewProjection;
    varying vec2 coord;
    void main(){coord=uv;gl_Position=worldViewProjection*vec4(position,1.);}`,
    fragmentSource:`precision highp float;
    varying vec2 coord;
    uniform float strength;
    void main(){
      float r=abs(coord.y*2.-1.);
      float f=1.-coord.x;
      vec3 light=vec3(.02,.48,1.)*exp(-5.*r*r)+vec3(.78,1.,1.)*exp(-120.*r*r);
      gl_FragColor=vec4(light,strength*f*(1.-r));
    }`
  },{attributes:['position','uv'],uniforms:['worldViewProjection','strength'],needAlphaBlending:true})
  glow.alphaMode=Constants.ALPHA_ADD
  glow.backFaceCulling=false
  return [-1,1].map(side=>{
    const paths=[-1,1].map(y=>Array.from({length:segments+1},(_,i)=>new V(0,y,i)))
    const ribbon=CreateRibbon('Engine wake',{pathArray:paths,updatable:true},scene)
    ribbon.material=glow
    ribbon.setEnabled(false)
    return {
      hide(){ribbon.setEnabled(false)},
      draw(points:V[],eye:V,strength:number){
        for(let i=0;i<paths[0].length;i++){
          const direction=points[Math.max(0,i-1)].subtract(points[Math.min(segments,i+1)]).normalize()
          const width=V.Cross(direction,eye.subtract(points[i])).normalize().scaleInPlace(1.25+i*.06)
          const nozzle=new V(side*1.14,0,-2.58)
          nozzle.rotateByQuaternionToRef(facing(direction),nozzle).addInPlace(points[i])
          nozzle.subtractToRef(width,paths[0][i])
          nozzle.addToRef(width,paths[1][i])
        }
        glow.setFloat('strength',strength)
        CreateRibbon('Engine wake',{pathArray:paths,instance:ribbon},scene)
        ribbon.setEnabled(true)
      }
    }
  })
}

export function createGateTransit(scene:Scene,ship:TransformNode,camera:FreeCamera){
  const wake=createWake(scene)
  let pulse:{gate:Entity,time:number}|undefined
  return {
    get pulse(){return pulse},
    hide(){
      pulse=undefined
      for(const trail of wake)trail.hide()
    },
    draw(gate:Entity,endpoint:V,time:number){
      const entering=time<0
      const rotation=gateFacing(gate)
      const offset=endpoint.subtract(gate.position)
      const axis=V.Forward().rotateByQuaternionToRef(rotation,V.Zero())
      if(V.Dot(offset,axis)<0)axis.negateInPlace()
      // Bend oblique approaches clear of the rim, normal to the surface at contact.
      function point(t:number){
        const u=Math.min(1,Math.abs(t)/(entering?approachTime:exitTime))
        const p=2*u-u*u
        if(!entering)return gate.position.add(offset.scale(p))
        const lead=Math.min(82,Math.max(V.Dot(offset,axis),offset.length()-35))
        return gate.position.add(offset.scale(p*p)).addInPlace(axis.scale(lead*p*(1-p)))
      }
      const age=Math.min(.56,entering?time+approachTime:time)
      const points=Array.from({length:segments+1},(_,i)=>point(time-age*i/segments))
      const position=points[0]
      const heading=facing(entering?position.subtract(points[1]):axis)
      ship.position.copyFrom(position)
      ship.rotationQuaternion!.copyFrom(heading)
      const near=1-Math.min(1,Math.abs(time)/1.1)
      // Keep screen travel left to right across the cut to the forward camera.
      const view=new V(entering?14:22,7,entering?-19:18).scaleInPlace(1+near*1.35)
      view.rotateByQuaternionToRef(heading,camera.position).addInPlace(position)
      const aim=V.Lerp(position,gate.position,.13)
      camera.rotationQuaternion!.copyFrom(facing(aim.subtract(camera.position)))
      camera.fov=.92
      const strength=Math.min(1,(time+approachTime)*3,(exitTime-time)*3)
      pulse={gate,time}
      for(const trail of wake)trail.draw(points,camera.position,strength)
    }
  }
}
