import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'
import {World} from '../src/world/world.ts'
import {Navigation} from '../src/navigation.ts'
import {Flight} from '../src/flight.ts'

function setup(){
  const world=new World()
  const station=world.entities[0]
  const nav=new Navigation(station)
  nav.tactical=true
  const f=new Flight(station.position)
  const keys=new Set<string>()
  const advance=(seconds:number)=>{
    for(let i=0;i<60*seconds;i++)f.update(1/60,keys,nav)
  }
  const clearance=()=>V.Distance(f.position,nav.target.position)-nav.target.radius
  return {world,nav,f,advance,clearance}
}

test('approach and keep range converge outside the station',()=>{
  const {nav,f,advance,clearance}=setup()
  nav.command('approach',f.position)
  advance(10)
  assert.ok(Math.abs(clearance()-15)<1)
  nav.command('keep range',f.position)
  advance(10)
  assert.ok(Math.abs(clearance()-nav.range)<1)
})

test('orbit advances tangentially and stop cancels motion',()=>{
  const {nav,f,advance,clearance}=setup()
  nav.command('orbit',f.position)
  advance(10)
  const start=f.position.clone()
  advance(4)
  assert.ok(V.Distance(f.position,start)>100)
  assert.ok(Math.abs(clearance()-nav.range)<1)
  nav.command('stop',f.position)
  advance(2)
  assert.ok(f.velocity.length()<.001)
})

test('switching contacts cancels orders and moving targets are tracked',()=>{
  const {nav,f,advance,clearance,world}=setup()
  nav.command('orbit',f.position)
  const contact=world.entities[3]
  nav.select(contact)
  assert.equal(nav.order,'stop')
  nav.command('keep range',f.position)
  contact.velocity.set(10,0,0)
  for(let i=0;i<600;i++){
    contact.velocity.scaleAndAddToRef(1/60,contact.position)
    advance(1/60)
  }
  assert.ok(Math.abs(clearance()-nav.range)<1)
})
