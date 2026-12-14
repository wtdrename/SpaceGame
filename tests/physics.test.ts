import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'
import {World} from '../src/world/world.ts'
import {canDetect} from '../src/world/sensors.ts'
import {resolveCollisions} from '../src/world/collisions.ts'

test('sensors measure 3D range and retain known sites when a contact is lost',()=>{
  const w=new World()
  const npc=w.traffic[0]
  npc.position.set(0,300,0)
  assert.ok(canDetect(w.player,npc))
  assert.ok(canDetect(npc,w.player))
  w.select(npc)
  w.player.nav.tactical=true
  w.player.nav.command('approach',w.player.position)
  npc.position.y=305
  w.update(.01)
  assert.equal(w.visible(npc),false)
  assert.equal(w.player.nav.order,'stop')
  assert.ok(w.visible(w.system.gates[0]))
})

test('equal hulls share collision correction and stationary sites stay fixed',()=>{
  const w=new World()
  const [a,b]=w.traffic
  a.position.setAll(0)
  b.position.set(6,0,0)
  a.velocity.set(10,0,0)
  b.velocity.set(-10,0,0)
  resolveCollisions([a,b],[])
  assert.equal(a.velocity.x,0)
  assert.equal(b.velocity.x,0)
  assert.equal(V.Distance(a.position,b.position),8)
  const refinery=w.entities[1]
  const before=refinery.position.clone()
  a.position.copyFrom(before)
  resolveCollisions([a],[refinery])
  assert.equal(V.Distance(a.position,before),refinery.radius+a.radius)
  assert.deepEqual(refinery.position,before)
})

test('free warp runs dry, emergency warp consumes charge and idle time restores it',()=>{
  const w=new World()
  w.player.fuel=.5
  assert.equal(w.startWarp(true),'')
  for(let i=0;i<20;i++)w.update(.1)
  assert.equal(w.warp.active,false)
  assert.ok(Math.abs(w.player.position.z-500)<1e-6)
  assert.equal(w.player.fuel,0)
  assert.equal(w.startWarp(true),'')
  assert.ok(w.warp.emergency)
  for(let i=0;i<10;i++)w.update(.1)
  const remaining=w.warp.energy
  assert.ok(remaining<100)
  w.warp.cancel(w.player)
  w.update(.1)
  assert.ok(w.warp.energy>remaining)
  assert.equal(w.player.fuel,0)
  assert.equal(w.player.flight.speed,0)
})
