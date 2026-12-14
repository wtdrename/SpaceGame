import test from 'node:test'
import assert from 'node:assert/strict'
import {World} from '../src/world/world.ts'

test('module changes require docking and cannot strand excess cargo',()=>{
  const {player,entities}=new World()
  assert.ok(player.equip('cargo'))
  player.position.copyFrom(entities[0].position)
  player.flight.docked=true
  assert.equal(player.equip('cargo'),'')
  assert.equal(player.capacity,6)
  player.metal=5
  assert.ok(player.equip('scanner'))
  assert.equal(player.module,'cargo')
  player.metal=4
  assert.equal(player.equip('drive'),'')
  player.resetFlight()
  assert.equal(player.flight.acceleration,1.2)
  assert.equal(player.capacity,4)
})

test('remote delivery charges the same fee for any pilot and uses station stock',()=>{
  const w=new World()
  for(const pilot of [w.player,...w.traffic]){
    pilot.fuel=0
    pilot.credits=19
    assert.ok(w.market.assist(pilot))
    pilot.credits=100
    const station=w.entities[0].credits!
    assert.equal(w.market.assist(pilot),'')
    assert.equal(pilot.credits,30)
    assert.equal(w.entities[0].credits,station+70)
    assert.equal(pilot.fuel,25)
  }
  assert.equal(w.market.fuelStock,875)
})

test('station supply and local fuel transfer conserve fuel and enforce range and capacity',()=>{
  const w=new World()
  const donor=w.traffic[0]
  w.player.fuel=0
  assert.ok(w.market.transferFuel(donor,w.player,10))
  donor.position.copyFrom(w.player.position)
  assert.equal(w.market.transferFuel(donor,w.player,10),'')
  assert.equal(w.player.fuel,10)
  assert.equal(donor.fuel,90)
  assert.ok(w.market.transferFuel(donor,w.player,91))
  assert.ok(w.market.refuel(w.player))
  w.player.position.copyFrom(w.entities[0].position)
  w.player.flight.docked=true
  assert.equal(w.market.refuel(w.player),'')
  assert.equal(w.player.fuel,100)
  assert.equal(w.market.fuelStock,910)
  assert.equal(w.player.credits,70)
})
