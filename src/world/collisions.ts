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

// Called after each shared flight step, with only active ships in ordinary space.
export function resolveCollisions(ships:Vessel[],sites:Entity[]):void{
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
      if(site.kind==='station'||site.kind==='refinery'||site.kind==='gate')separate(ship,site,false)
    }
  }
}
