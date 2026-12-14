import {Vector3 as V,Quaternion as Q} from '@babylonjs/core/Maths/math.vector.js'
import {CubicBezier} from './curve.ts'
import type {Navigation} from './navigation.ts'

export const cruise = 75
export const maxSpeed = 145
const step = 1/120
const clamp = (x:number,min:number,max:number)=>Math.max(min,Math.min(max,x))
const approach = (x:number,target:number,delta:number)=>x+clamp(target-x,-delta,delta)

function dockingPath(origin:V,heading:V,port:V){
  const lead=Math.min(70,V.Distance(origin,port)*.3)
  const curve=new CubicBezier(origin,origin.add(heading.scale(lead)),port.subtract(new V(0,0,lead)),port)
  return {origin,heading,curve}
}

function inRange(value:number,min:number,max:number){
  return Number.isFinite(value)&&value>=min&&value<=max
}

function vector(data:number[],limit:number){
  if(!Array.isArray(data)||data.length!==3||!data.every(n=>inRange(n,-limit,limit)))
    throw new Error('Invalid flight vector')
  return V.FromArray(data)
}

export class Flight {
  acceleration=1
  position=V.Zero()
  velocity=V.Zero()
  readonly orientation=Q.Identity()
  private rotationStep=Q.Identity()
  private dockRoll=0
  bank=0
  boost=false
  braking=false
  docked=false
  private steerX=0
  private steerY=0
  private drive=0
  private throttle=0
  private lateral=0
  private right=new V(1,0,0)
  private remainder=0
  private distance=0
  private path?:ReturnType<typeof dockingPath>
  private direction=new V(0,0,1)
  private port:V

  constructor(port:V){ this.port=port.clone() }
  get approaching(){return !!this.path}
  get speed(){return this.velocity.length()*(this.drive<0?-1:1)}
  get setSpeed(){return this.throttle}

  stop(){
    this.path=undefined
    this.boost=this.braking=false
    this.steerX=this.steerY=this.throttle=this.drive=this.lateral=this.bank=0
    this.distance=this.remainder=this.dockRoll=0
    this.velocity.setAll(0)
  }

  snapshot(){
    return {
      position:this.position.asArray(),velocity:this.velocity.asArray(),orientation:this.orientation.asArray(),
      bank:this.bank,drive:this.drive,throttle:this.throttle,lateral:this.lateral,remainder:this.remainder,
      boost:this.boost,braking:this.braking,docked:this.docked,
      path:this.path?{origin:this.path.origin.asArray(),heading:this.path.heading.asArray(),
        distance:this.distance,roll:this.dockRoll}:null
    }
  }

  restore(data:ReturnType<Flight['snapshot']>){
    const {orientation,bank,drive,throttle,lateral,remainder,boost,braking,docked,path}=data
    const position=vector(data.position,1e12),velocity=vector(data.velocity,2100)
    if(!Array.isArray(orientation)||orientation.length!==4||!orientation.every(Number.isFinite)||
      !inRange(Math.hypot(...orientation),.999,1.001)||!inRange(bank,-1,1)||
      !inRange(drive,-25,2100)||!inRange(throttle,0,cruise+1e-8)||!inRange(lateral,-30,30)||
      !inRange(remainder,-1e-9,step)||[boost,braking,docked].some(v=>typeof v!=='boolean')||
      (boost&&braking)||(docked&&(path!==null||!position.equals(this.port)||velocity.lengthSquared()!==0)))
      throw new Error('Invalid flight state')
    let restoredPath
    if(path!==null){
      const origin=vector(path.origin,1e12),heading=vector(path.heading,1)
      restoredPath=dockingPath(origin,heading,this.port)
      if(!inRange(heading.length(),.999,1.001)||!inRange(path.roll,-Math.PI,Math.PI)||
        !inRange(path.distance,0,restoredPath.curve.length)||
        !position.equalsWithEpsilon(restoredPath.curve.atDistance(path.distance),1e-5))
        throw new Error('Invalid docking path')
    }
    this.stop()
    this.position.copyFrom(position)
    this.velocity.copyFrom(velocity)
    this.orientation.copyFrom(Q.FromArray(orientation))
    this.bank=bank
    this.drive=drive
    this.throttle=throttle
    this.lateral=lateral
    this.remainder=remainder
    this.boost=boost
    this.braking=braking
    this.docked=docked
    this.path=restoredPath
    this.distance=path?.distance??0
    this.dockRoll=path?.roll??0
  }

  setThrottle(speed:number){
    if(!this.path&&!this.docked)this.throttle=clamp(speed,0,cruise)
  }

  steer(x:number,y:number){
    if(this.path||this.docked)return
    const scale=Math.max(1,Math.hypot(x,y))
    this.steerX=x/scale
    this.steerY=y/scale
  }

  private heading(){
    return this.direction.set(0,0,1).rotateByQuaternionToRef(this.orientation,this.direction)
  }

  toggleDock(){
    this.boost=this.braking=false
    this.lateral=0
    this.steerX=this.steerY=0
    if(this.docked){
      this.position.z-=28
      this.docked=false
    }else if(this.path){
      this.path=undefined
      this.setThrottle(this.drive)
    }else{
      this.throttle=0
      this.dockRoll=this.orientation.toEulerAngles().z
      this.path=dockingPath(this.position.clone(),this.heading().clone(),this.port)
      this.distance=0
    }
  }

  update(dt:number,keys:ReadonlySet<string>,nav?:Navigation){
    // Bound catch-up after a stalled frame or inactive tab.
    this.remainder+=Math.min(.1,dt)
    while(this.remainder+1e-10>=step){
      this.remainder-=step
      if(this.path)this.dockStep(this.path.curve)
      else if(!this.docked){
        if(nav?.tactical)this.tacticalStep(nav.guide(this.position))
        else this.manualStep(keys)
      }
    }
  }

  private tacticalStep(desired:V){
    this.lateral=0
    this.boost=this.braking=false
    this.bank*=1-step*7
    this.throttle=desired.length()
    if(this.throttle>.1){
      const yaw=Math.atan2(desired.x,desired.z)
      const pitch=-Math.atan2(desired.y,Math.hypot(desired.x,desired.z))
      Q.RotationYawPitchRollToRef(yaw,pitch,0,this.rotationStep)
      Q.SlerpToRef(this.orientation,this.rotationStep,step*5,this.orientation)
    }
    desired.subtractToRef(this.velocity,this.direction)
    const change=this.direction.length()
    if(change>0)this.direction.scaleAndAddToRef(Math.min(1,step*60*this.acceleration/change),this.velocity)
    this.drive=this.velocity.length()
    this.velocity.scaleAndAddToRef(step,this.position)
  }

  private manualStep(keys:ReadonlySet<string>){
    const horizontal=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))
    const vertical=Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'))
    const turn=(horizontal||this.steerX)*2.4
    // Rotate about the ship's own axes, including when flying inverted.
    const roll=(Number(keys.has('KeyQ'))-Number(keys.has('KeyE')))*Math.PI
    Q.RotationYawPitchRollToRef(turn*step,(vertical||this.steerY)*2.1*step,roll*step,this.rotationStep)
    this.orientation.multiplyInPlace(this.rotationStep).normalize()
    this.bank+=(-turn*.25-this.bank)*step*7
    this.braking=keys.has('Space')
    const reverse=keys.has('KeyX')
    this.boost=!this.braking&&!reverse&&(keys.has('ShiftLeft')||keys.has('ShiftRight'))
    const thrust=Number(keys.has('KeyW'))-Number(keys.has('KeyS'))
    this.setThrottle(this.braking?0:this.throttle+thrust*step*50)
    const target=this.braking?0:reverse?-25:this.boost?maxSpeed:this.throttle
    const rate=this.braking?120:this.boost?95:this.drive>target?65:45
    this.drive=approach(this.drive,target,step*rate*this.acceleration)
    const strafe=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))
    this.lateral=approach(this.lateral,this.braking?0:strafe*30,step*90*this.acceleration)
    // Strafe in the local frame without changing the nose or cruise setting.
    this.velocity.scaleInPlace(1-step*4)
    this.heading().scaleAndAddToRef(this.drive*step*4,this.velocity)
    this.right.set(1,0,0).rotateByQuaternionToRef(this.orientation,this.right)
    this.right.scaleAndAddToRef(this.lateral*step*4,this.velocity)
    const speed=this.velocity.length()
    const limit=Math.hypot(this.drive,this.lateral)
    if(speed>limit)this.velocity.scaleInPlace(limit/speed)
    this.velocity.scaleAndAddToRef(step,this.position)
  }

  private dockStep(path:CubicBezier){
    this.bank*=1-7*step
    this.drive=Math.min(58,8+Math.sqrt(19*Math.max(0,path.length-this.distance)))
    this.distance+=this.drive*step
    this.position.copyFrom(path.atDistance(this.distance))
    if(this.distance>=path.length){
      this.path=undefined
      this.docked=true
      this.drive=this.bank=0
      this.orientation.set(0,0,0,1)
      this.velocity.setAll(0)
      return
    }
    const tangent=path.atDistance(this.distance+1).subtract(this.position)
    const yaw=Math.atan2(tangent.x,tangent.z)
    const pitch=-Math.atan2(tangent.y,Math.hypot(tangent.x,tangent.z))
    this.dockRoll=approach(this.dockRoll,0,Math.PI*step)
    Q.RotationYawPitchRollToRef(yaw,pitch,this.dockRoll,this.orientation)
    this.velocity.copyFrom(this.heading()).scaleInPlace(this.drive)
  }
}
