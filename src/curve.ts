import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'

// Port of RPG_WORLD_V3 d32a22f, Utils/CubicBezier.cs and the arc lookup
// from Vehicles/FlyingVehicleController.cs. Each path snapshots its controls.
const samples = 32
export class CubicBezier {
  private readonly points: Vector3[]
  private readonly arc = new Float64Array(samples + 1)

  constructor(a: Vector3, b: Vector3, c: Vector3, d: Vector3) {
    this.points = [a,b,c,d].map(p => p.clone())
    let prev = a
    for (let i=1; i<=samples; i++) {
      const next = this.evaluate(i/samples)
      this.arc[i] = this.arc[i-1] + Vector3.Distance(prev,next)
      prev = next
    }
  }

  evaluate(t: number) {
    const [a,b,c,d] = this.points
    const u = 1-t
    const p = a.scale(u*u*u)
    b.scaleAndAddToRef(3*u*u*t,p)
    c.scaleAndAddToRef(3*u*t*t,p)
    d.scaleAndAddToRef(t*t*t,p)
    return p
  }

  get length() { return this.arc[samples] }

  atDistance(distance: number) {
    if (distance <= 0) return this.evaluate(0)
    if (distance >= this.length) return this.evaluate(1)
    let lo = 0, hi = samples
    while (hi-lo > 1) {
      const mid = (lo+hi) >> 1
      if (this.arc[mid] < distance) lo = mid
      else hi = mid
    }
    const segment = this.arc[hi]-this.arc[lo]
    const fraction = segment > 0 ? (distance-this.arc[lo])/segment : 0
    return this.evaluate((lo+fraction)/samples)
  }
}
