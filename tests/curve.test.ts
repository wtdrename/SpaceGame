import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'
import {CubicBezier} from '../src/curve.ts'

test('Bernstein weights, endpoints and control snapshots',()=>{
  const a = V.Zero()
  const path = new CubicBezier(a,new V(8,0,0),new V(0,8,0),new V(0,0,8))
  a.x = 9
  assert.deepEqual(path.atDistance(-1).asArray(),[0,0,0])
  assert.deepEqual(path.evaluate(.5).asArray(),[3,3,1])
  assert.deepEqual(path.atDistance(100).asArray(),[0,0,8])
})
test('arc lookup corrects nonuniform parameter speed',()=>{
  const a = V.Zero()
  const path = new CubicBezier(a,a,a,new V(0,0,100))
  assert.equal(path.length,100)
  for(let i=1;i<100;i++) assert.ok(Math.abs(path.atDistance(i).z-i)<.08)
})
test('zero length approach stays finite',()=>{
  const a = V.Zero()
  assert.equal(new CubicBezier(a,a,a,a).atDistance(1).length(),0)
})
