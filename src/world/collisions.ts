import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'
import type {Vessel} from './vessel.ts'
import type {Entity} from './world.ts'

// Remove only the closing velocity. Equal hulls share the impulse, sites stay fixed.
function separate(ship:Vessel,other:Entity,movable:boolean){
  const radius=ship.radius+other.radius
  const squared=V.DistanceSquared(ship.position,other.position)
  if(squared>=radius*radius)return
  const distance=Math.sqrt(squared)
  const normal=distance>1e-8?ship.position.subtract(other.position).scaleInPlace(1/distance):V.Right()
  const share=movable?.5:1
  const correction=(radius-distance)*share
  normal.scaleAndAddToRef(correction,ship.position)
  if(movable)normal.scaleAndAddToRef(-correction,other.position)
  const closing=V.Dot(other.velocity,normal)-V.Dot(ship.velocity,normal)
  if(closing<=0)return
  normal.scaleAndAddToRef(closing*share,ship.velocity)
  if(movable)normal.scaleAndAddToRef(-closing*share,other.velocity)
}

function inDockLane(ship:Vessel,station:Entity){
  const dx=ship.position.x-station.position.x
  const dy=ship.position.y-station.position.y
  return ship.position.z<=station.position.z&&dx*dx+dy*dy<=8*8
}

// Gate normals point towards the system origin. The frame is 20 m deep,
// while the energy surface only makes contact at the centre plane.
function gateContact(ship:Vessel,gate:Entity){
  if(V.DistanceSquared(ship.position,gate.position)>(gate.radius+ship.radius)**2)return false
  const normal=gate.position.negate().normalize()
  const radial=ship.position.subtract(gate.position)
  const depth=V.Dot(radial,normal)
  normal.scaleAndAddToRef(-depth,radial)
  if(depth<0)normal.negateInPlace()
  const radius=radial.length()
  const opening=39-ship.radius
  const inside=radius<opening
  const overlap=ship.radius+(inside?0:10)-Math.abs(depth)
  if(overlap<=0)return false
  // Slide along the inner or outer wall when approaching the rim sideways.
  const inner=radius-opening
  const outer=59+ship.radius-radius
  if(!inside&&Math.min(inner,outer)<overlap){
    if(outer<=0)return false
    radial.scaleInPlace((inner<outer?-1:1)/radius)
    radial.scaleAndAddToRef(Math.min(inner,outer),ship.position)
    radial.scaleAndAddToRef(Math.max(0,-V.Dot(ship.velocity,radial)),ship.velocity)
    return false
  }
  normal.scaleAndAddToRef(overlap,ship.position)
  const closing=-V.Dot(ship.velocity,normal)
  if(closing<=0)return false
  normal.scaleAndAddToRef(closing,ship.velocity)
  return inside
}

// Called after each shared flight step, with only active ships in ordinary space.
export function resolveCollisions(ships:Vessel[],sites:Entity[],pilot?:Vessel){
  let contact:Entity|undefined
  for(let i=0;i<ships.length;i++){
    const ship=ships[i]
    // The automatic docking curve owns the hull until it docks or is cancelled.
    if(ship.flight.docked||ship.flight.approaching)continue
    for(let j=i+1;j<ships.length;j++){
      const other=ships[j]
      if(!other.flight.docked&&!other.flight.approaching)separate(ship,other,true)
    }
    for(const site of sites){
      if(site.kind==='station'&&inDockLane(ship,site))continue
      if(site.kind==='gate'){
        if(gateContact(ship,site)&&ship===pilot)contact=site
      }else if(site.kind==='station'||site.kind==='refinery')separate(ship,site,false)
    }
  }
  return contact
}
