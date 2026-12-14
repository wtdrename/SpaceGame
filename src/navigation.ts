import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'
import type {Entity} from './world/world.ts'

export type Order = 'stop'|'approach'|'orbit'|'keep range'

export class Navigation {
  tactical=false
  order:Order='stop'
  range=120
  target:Entity
  private radial=V.Zero()
  private tangent=V.Zero()
  private desired=V.Zero()
  private axis=V.Up()

  constructor(target:Entity){ this.target=target }

  get orbitAxis():'x'|'y'{return this.axis.x===1?'x':'y'}
  set orbitAxis(value:'x'|'y'){
    if(value!=='x'&&value!=='y')throw new Error('Invalid orbit axis')
    this.axis.set(value==='x'?1:0,value==='y'?1:0,0)
  }

  select(target:Entity){
    if(target.id!==this.target.id)this.order='stop'
    this.target=target
  }

  command(order:Order,position:V){
    this.order=order
    if(order==='orbit'){
      position.subtractToRef(this.target.position,this.radial)
      this.axis.set(0,1,0)
      if(Math.abs(this.radial.y)>.95*this.radial.length())this.axis.set(1,0,0)
    }
  }

  // Set a velocity relative to the contact. Match moving targets at the chosen range.
  guide(position:V){
    const out=this.desired.setAll(0)
    if(this.order==='stop')return out
    const target=this.target
    position.subtractToRef(target.position,this.radial)
    const distance=this.radial.length()
    if(distance<.001)this.radial.set(0,0,-1)
    else this.radial.scaleInPlace(1/distance)
    const radius=target.radius+(this.order==='approach'?15:this.range)
    const error=distance-radius
    const radialSpeed=Math.min(62,Math.abs(error)*1.25,Math.sqrt(Math.abs(error)*72))
    out.copyFrom(target.velocity)
    this.radial.scaleAndAddToRef(-Math.sign(error)*radialSpeed,out)
    if(this.order==='orbit'){
      V.CrossToRef(this.axis,this.radial,this.tangent)
      this.tangent.normalize().scaleAndAddToRef(Math.min(36,Math.sqrt(9*radius)),out)
    }
    const speed=out.length()
    if(speed>75)out.scaleInPlace(75/speed)
    return out
  }
}
