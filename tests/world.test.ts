import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'
import {World} from '../src/world/world.ts'

test('moving a site preserves identity and stock and rejects overlaps',()=>{
  const world=new World()
  const [hub,refinery]=world.entities
  const before=refinery.position.clone()
  assert.equal(world.moveSite(refinery.id,hub.position),false)
  assert.equal(world.moveSite(refinery.id,new V(-180,5,170)),true)
  assert.equal(refinery.position.x,-180)
  world.resetLayout()
  assert.ok(refinery.position.equals(before))
  assert.equal(refinery.cargo,'4 metal lots')
})

test('a trade uses shared stock and rejects stale prices and remote orders',()=>{
  const world=new World()
  const [hub,refinery]=world.entities
  const {player,market}=world
  const total=()=>player.credits+(hub.credits??0)+(refinery.credits??0)
  const start=total()
  const price=world.buyPrice
  assert.equal(market.trade(player,'buy metal',price),false)
  player.position.copyFrom(refinery.position)
  assert.equal(market.trade(player,'buy metal',price),true)
  assert.equal(market.trade(player,'buy metal',price),false)
  assert.equal(player.metal,1)
  assert.equal(refinery.cargo,'3 metal lots')
  const sale=world.salePrice
  player.position.copyFrom(hub.position)
  assert.equal(market.trade(player,'sell metal',sale),true)
  assert.equal(market.trade(player,'sell metal',world.salePrice),false)
  assert.equal(player.credits,250-price+sale)
  assert.equal(total(),start)
  assert.equal(player.metal,0)
})

test('local shipping conserves credits and reset retains entity references',()=>{
  const world=new World()
  const credits=()=>world.entities.reduce((sum,e)=>sum+(e.credits??0),0)
  const total=credits()
  const hub=world.entities[0]
  const miner=world.entities.find(e=>e.kind==='miner')!
  const start=miner.position.clone()
  for(let i=0;i<600;i++)world.update(.1)
  assert.equal(credits(),total)
  assert.ok((miner.credits??0)>500)
  assert.ok((hub.credits??0)<50000)
  world.reset()
  assert.equal(hub,world.entities[0])
  assert.ok(miner.position.equals(start))
  assert.equal(miner.credits,500)
  assert.equal(hub.credits,50000)
})

test('local activity pauses outside the 3D simulation radius and resumes on return',()=>{
  const world=new World()
  const ship=world.entities.find(e=>e.kind==='hauler')!
  const start=ship.position.clone()
  world.player.position.copyFrom(start.add(new V(0,1001,0)))
  world.update(.1)
  assert.ok(ship.position.equals(start))
  assert.equal(ship.velocity.lengthSquared(),0)
  world.player.position.copyFrom(start)
  world.update(.1)
  assert.ok(V.Distance(start,ship.position)>0)
})

test('all pilots have the same mining time, range, wallet and hold constraints',()=>{
  const world=new World()
  const {market}=world
  for(const ship of [world.player,...world.traffic]){
    world.reset()
    ship.position.copyFrom(market.site('mine').position)
    for(let i=0;i<39;i++)assert.equal(market.extract(ship,.1),false)
    ship.position.setAll(0)
    assert.equal(market.extract(ship,.1),false)
    assert.equal(ship.miningSeconds,0)
    ship.position.copyFrom(market.site('mine').position)
    for(let i=0;i<40;i++)market.extract(ship,.1)
    assert.equal(ship.ore,1)
    assert.equal(market.trade(ship,'sell ore',30),false)
    ship.position.copyFrom(market.site('sell ore').position)
    const balance=ship.credits
    assert.equal(market.trade(ship,'sell ore',30),true)
    assert.equal(ship.credits,balance+30)
    ship.credits=0
    assert.equal(market.trade(ship,'buy metal',market.buyPrice),false)
    ship.credits=250
    ship.ore=3
    assert.equal(market.trade(ship,'buy metal',market.buyPrice),true)
    assert.equal(market.trade(ship,'buy metal',market.buyPrice),false)
    assert.equal(ship.used,4)
  }
})

test('same tactical order gives the player and NPC identical trajectories',()=>{
  const {player,traffic,entities}=new World()
  for(const ship of [player,traffic[0]]){
    ship.position.setAll(0)
    ship.nav.tactical=true
    ship.nav.select(entities[0])
    ship.nav.command('approach',ship.position)
    for(let i=0;i<60;i++)ship.flight.update(1/60,new Set(),ship.nav)
  }
  assert.deepEqual(player.position,traffic[0].position)
  assert.deepEqual(player.velocity,traffic[0].velocity)
  assert.deepEqual(player.flight.orientation,traffic[0].flight.orientation)
})
