import {FreeCamera} from '@babylonjs/core/Cameras/freeCamera'
import {Vector3 as V,Quaternion as Q} from '@babylonjs/core/Maths/math.vector'
import type {Mesh} from '@babylonjs/core/Meshes/mesh'
import type {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import type {Scene} from '@babylonjs/core/scene'
import {maxSpeed,type Flight} from './flight.ts'

export function createCamera(scene:Scene,view:HTMLCanvasElement,ship:TransformNode,jets:Mesh[]){
  const camera=new FreeCamera('chase',V.Zero(),scene)
  camera.minZ=.1
  camera.maxZ=20000
  camera.fov=.94
  camera.updateUpVectorFromRotation=true
  const cameraRotation=camera.rotationQuaternion=Q.Identity()
  const shipRotation=ship.rotationQuaternion=Q.Identity()
  const frame=Q.Identity(), orbit=Q.Identity(), tilt=Q.Identity(), offset=V.Zero()
  const initialPitch=.32, initialDistance=46
  let yaw=0, pitch=initialPitch, zoom=initialDistance, distance=initialDistance
  let tactical=false, blend=0, surge=0
  let pointer:number|null=null
  const listeners=new AbortController()
  const {signal}=listeners

  function release(){
    if(pointer!==null && view.hasPointerCapture(pointer))view.releasePointerCapture(pointer)
    pointer=null
  }
  view.addEventListener('contextmenu',e=>{
    if(tactical)e.preventDefault()
  },{signal})
  view.addEventListener('pointerdown',e=>{
    if(!tactical || e.button!==2)return
    pointer=e.pointerId
    view.setPointerCapture(pointer)
  },{signal})
  view.addEventListener('pointermove',e=>{
    if(e.pointerId!==pointer)return
    if(!(e.buttons&2))return release()
    yaw-=e.movementX*.005
    pitch=Math.max(-1.48,Math.min(1.48,pitch-e.movementY*.005))
  },{signal})
  view.addEventListener('pointerup',release,{signal})
  view.addEventListener('lostpointercapture',release,{signal})
  window.addEventListener('blur',release,{signal})
  view.addEventListener('wheel',e=>{
    if(!tactical || e.ctrlKey)return
    e.preventDefault()
    const unit=e.deltaMode===1?16:e.deltaMode===2?view.clientHeight:1
    zoom=Math.max(14,Math.min(220,zoom*Math.exp(e.deltaY*unit*.0016)))
  },{signal,passive:false})
  scene.onDisposeObservable.addOnce(()=>{
    release()
    listeners.abort()
  })

  function reset(orientation=Q.Identity()){
    release()
    frame.copyFrom(orientation)
    yaw=blend=surge=0
    pitch=initialPitch
    zoom=distance=initialDistance
  }

  function update(flight:Flight,dt:number,isTactical:boolean){
    if(tactical&&!isTactical)release()
    tactical=isTactical
    const {orientation,bank,speed,boost}=flight
    ship.position.copyFrom(flight.position)
    Q.RotationYawPitchRollToRef(0,0,bank,tilt)
    orientation.multiplyToRef(tilt,shipRotation)
    for(const jet of jets){
      jet.isVisible=boost
      jet.scaling.y=.4+Math.min(1,Math.max(0,speed)/maxSpeed)*1.65
      jet.position.z=-2.61-jet.scaling.y*.5
    }

    // Interpolate the orbit frame, not world positions, so a change of
    // viewpoint never moves the camera through the ship.
    const follow=1-Math.exp(-11*dt)
    Q.RotationYawPitchRollToRef(yaw,pitch,0,orbit)
    Q.SlerpToRef(frame,tactical?orbit:orientation,follow,frame)
    blend+=(Number(tactical)-blend)*follow
    surge+=(Math.min(1,Math.abs(speed)/maxSpeed)-surge)*(1-Math.exp(-4*dt))
    distance+=(zoom-distance)*follow
    const depth=(12+surge*2.7)*(1-blend)+distance*blend
    const height=(4.4+surge*.65)*(1-blend)+distance*.09*blend
    offset.set(0,height,-depth).rotateByQuaternionToRef(frame,camera.position)
    camera.position.addInPlace(ship.position)
    Q.RotationYawPitchRollToRef(0,.145*(1-blend),bank*.12*(1-blend),tilt)
    frame.multiplyToRef(tilt,cameraRotation)
    camera.fov=(.94+surge*.18)*(1-blend)+1.08*blend
  }

  return {camera,update,reset}
}
