import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'
import type {Vessel} from './vessel.ts'
import type {Entity} from './world.ts'

// Charted sites are navigation references, even outside live sensor range.
export function canDetect(ship:Vessel,target:Entity):boolean{
  if(ship.id===target.id)return false
  if(target.kind!=='signature'&& !('flight' in target))return true
  return ship.sensorRange>=0&&V.DistanceSquared(ship.position,target.position)<=ship.sensorRange**2
}
