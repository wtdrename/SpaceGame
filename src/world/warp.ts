import {Vector3 as V,Quaternion as Q} from '@babylonjs/core/Maths/math.vector.js'
import type {Vessel} from './vessel.ts'
import type {Entity} from './world.ts'

const speed=2000,backupSpeed=350
const fuelMeters=1000,backupMeters=120

export class Warp {
  active=false
  emergency=false
  energy=100
  private direction=V.Forward()
  private remaining:number|null=null
  private currentSpeed=0
  private facing=Q.Identity()

  start(ship:Vessel,target?:Entity,emergency=false):string{
    if(this.active)return 'Warp already active'
    if(ship.flight.docked||ship.flight.approaching)return 'Leave the dock or cancel docking first'
    if(emergency){
      if(ship.fuel>0)return 'Reserve drive requires an empty tank'
      if(this.energy<1)return 'Reserve drive recharging'
    }else if(ship.fuel<=0)return 'Out of fuel. Use emergency warp'
    if(target){
      // Lock the coordinates at departure, including a moving contact's last known position.
      target.position.subtractToRef(ship.position,this.direction)
      const gap=this.direction.length()-target.radius-15
      if(gap<=0)return 'Already in range'
      this.remaining=gap
      this.direction.normalize()
    }else{
      this.remaining=null
      this.direction.set(0,0,1).rotateByQuaternionToRef(ship.flight.orientation,this.direction)
      this.direction.normalize()
    }
    this.emergency=emergency
    this.active=true
    this.currentSpeed=0
    ship.nav.order='stop'
    ship.flight.stop()
    return ''
  }

  update(ship:Vessel,dt:number):void{
    if(dt<=0||!Number.isFinite(dt))return
    if(!this.active){
      this.energy=Math.min(100,this.energy+dt*5)
      return
    }
    const limit=this.emergency?backupSpeed:speed
    const available=this.emergency?this.energy*backupMeters:ship.fuel*fuelMeters
    const gap=Math.min(this.remaining??Infinity,available)
    // Reach cruising speed in one second. Brake in time for either limit.
    const rate=limit
    this.currentSpeed=Math.min(limit,this.currentSpeed+rate*dt,Math.sqrt(2*rate*gap))
    const travel=Math.min(gap,this.currentSpeed*dt)
    this.direction.scaleAndAddToRef(travel,ship.position)
    ship.velocity.copyFrom(this.direction).scaleInPlace(this.currentSpeed)
    const {x,y,z}=this.direction
    Q.RotationYawPitchRollToRef(Math.atan2(x,z),-Math.atan2(y,Math.hypot(x,z)),0,this.facing)
    Q.SlerpToRef(ship.flight.orientation,this.facing,1-Math.exp(-7*dt),ship.flight.orientation)
    if(this.emergency)this.energy=(available-travel)/backupMeters
    else ship.fuel=(available-travel)/fuelMeters
    if(this.remaining!==null)this.remaining-=travel
    if(travel>=gap)this.cancel(ship)
  }

  cancel(ship:Vessel):void{
    if(this.active)ship.flight.stop()
    this.active=this.emergency=false
    this.currentSpeed=0
    this.remaining=null
    this.direction.set(0,0,1)
  }

  snapshot(){
    return {active:this.active,emergency:this.emergency,energy:this.energy,
      direction:this.direction.asArray(),remaining:this.remaining,speed:this.currentSpeed}
  }

  restore(data:ReturnType<Warp['snapshot']>){
    const {active,emergency,energy,direction,remaining,speed:currentSpeed}=data
    if(typeof active!=='boolean'||typeof emergency!=='boolean'||
      !Number.isFinite(energy)||energy<0||energy>100||
      !Array.isArray(direction)||direction.length!==3||!direction.every(Number.isFinite)||
      Math.abs(Math.hypot(...direction)-1)>1e-6||
      !(remaining===null||(Number.isFinite(remaining)&&remaining>0))||
      !Number.isFinite(currentSpeed)||currentSpeed<0||currentSpeed>(emergency?backupSpeed:speed)||
      (!active&&(emergency||currentSpeed!==0||remaining!==null)))
      throw new Error('Invalid warp state')
    this.active=active
    this.emergency=emergency
    this.energy=energy
    this.direction.copyFrom(V.FromArray(direction))
    this.remaining=remaining
    this.currentSpeed=currentSpeed
  }
}
