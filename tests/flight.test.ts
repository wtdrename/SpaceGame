import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'
import {Flight,cruise,maxSpeed} from '../src/flight.ts'

const port=new V(77,23,258)
function run(f:Flight,seconds:number,buttons:string[]=[],fps=60){
  const keys=new Set(buttons)
  for(let i=0;i<seconds*fps;i++)f.update(1/fps,keys)
}

test('turns bank into the curve and momentum lags behind the nose',()=>{
  const f=new Flight(port)
  run(f,3,['KeyW'])
  f.steer(1,0)
  run(f,.25)
  assert.ok(f.bank<-.2)
  assert.ok(Math.atan2(f.velocity.x,f.velocity.z)<f.orientation.toEulerAngles().y)
  f.steer(0,0)
  run(f,2)
  assert.ok(Math.abs(f.bank)<.001)
  assert.ok(Math.abs(f.speed-cruise)<.1)
})

test('thrust ramps up, boost restores throttle, brakes override boost',()=>{
  const f=new Flight(port)
  run(f,.1,['KeyW'])
  const initial=f.speed
  run(f,.1,['KeyW'])
  assert.ok(initial>0&&f.speed>2*initial)
  const setting=f.setSpeed
  run(f,4,['ShiftRight'])
  assert.ok(Math.abs(f.speed-maxSpeed)<.1)
  run(f,3)
  assert.ok(Math.abs(f.speed-setting)<.01)
  run(f,1,['Space','ShiftLeft'])
  assert.equal(f.speed,0)
  assert.equal(f.boost,false)
  run(f,3,['KeyX'])
  assert.ok(Math.abs(f.speed+25)<.01)
})

test('same inputs give the same flight at 30 and 120 fps',()=>{
  function fly(fps:number){
    const f=new Flight(port)
    run(f,1,['KeyW'],fps)
    f.steer(.75,-.3)
    run(f,1,['ShiftLeft'],fps)
    run(f,.5,[],fps)
    return f
  }
  const a=fly(30),b=fly(120)
  assert.deepEqual(a.position,b.position)
  assert.deepEqual(a.velocity,b.velocity)
  assert.equal(a.bank,b.bank)
})

test('a stationary offset keeps turning until centered',()=>{
  const f=new Flight(port)
  f.steer(.5,-.25)
  run(f,.5)
  const first=f.orientation.clone()
  run(f,.5)
  assert.ok(first.x<0&&first.y>0)
  assert.ok(f.orientation.equalsWithEpsilon(first.multiply(first),1e-8))
  f.steer(0,0)
  const heading=f.orientation.clone()
  run(f,1)
  assert.ok(f.orientation.equalsWithEpsilon(heading,1e-8))
})

test('Q and E roll opposite ways, hold orientation and preserve forward thrust',()=>{
  const f=new Flight(port)
  run(f,.5,['KeyQ','KeyW'])
  assert.ok(f.orientation.z>.7)
  assert.equal(f.velocity.x,0)
  assert.equal(f.velocity.y,0)
  run(f,.5)
  assert.ok(f.orientation.z>.7)
  run(f,1,['KeyE'])
  assert.ok(f.orientation.z<-.7)
  run(f,.5,['KeyQ','KeyE'])
  assert.ok(f.orientation.z<-.7)
})

test('mouse right turns to local right when inverted, docking levels the ship',()=>{
  const f=new Flight(port)
  run(f,1,['KeyE'])
  f.steer(1,0)
  run(f,.25,['KeyW'])
  assert.ok(f.velocity.x<0)
  f.toggleDock()
  run(f,12,['KeyQ'])
  assert.ok(f.docked)
  assert.equal(f.orientation.w,1)
})

test('autopilot takes priority and hands back momentum on cancel',()=>{
  const f=new Flight(port)
  f.toggleDock()
  run(f,1,['ShiftLeft'])
  assert.ok(!f.boost&&f.approaching)
  const before=f.velocity.clone()
  f.toggleDock()
  run(f,1/60)
  assert.ok(V.Distance(before,f.velocity)<.001)
  f.toggleDock()
  run(f,10)
  assert.ok(f.docked)
  assert.deepEqual(f.position,port)
  assert.equal(f.speed,0)
})
