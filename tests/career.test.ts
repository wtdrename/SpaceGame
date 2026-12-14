import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'
import {World,gateFee} from '../src/world/world.ts'
import {Careers,factory} from '../src/career.ts'

function reload(world:World){return World.from(JSON.parse(JSON.stringify(world.snapshot())))}
function advance(world:World,seconds:number){
  for(let i=0;i<seconds*10;i++)world.update(.1)
}

test('buy, save and reload without replaying a transaction',()=>{
  const w=new World(456)
  w.player.position.copyFrom(w.entities[1].position)
  assert.ok(w.market.trade(w.player,'buy metal',w.buyPrice))
  const restored=reload(w)
  assert.deepEqual(restored.snapshot(),w.snapshot())
  assert.equal(restored.player.metal,1)
  assert.equal(restored.player.credits,198)
  assert.equal(restored.entities[1].cargo,'3 metal lots')
})

test('save in the middle of extraction and credit the hold only once',()=>{
  const w=new World()
  w.select(w.entities[2])
  w.player.nav.tactical=true
  w.player.position.copyFrom(w.entities[2].position)
  w.mining=true
  advance(w,2)
  const restored=reload(w)
  assert.equal(restored.player.nav.target,restored.entities[2])
  advance(restored,1.9)
  assert.equal(restored.player.ore,0)
  advance(restored,5)
  assert.equal(restored.player.ore,1)
  assert.equal(restored.mining,false)
})

test('gate travel charges once, leaves the local market behind and preserves the return route',()=>{
  const w=new World(324)
  w.select(w.system.gates[0])
  assert.ok(w.jump())
  const before=w.player.credits
  assert.equal(w.startWarp(),'')
  advance(w,.6)
  const restored=reload(w)
  advance(w,4)
  advance(restored,4)
  assert.deepEqual(restored.snapshot(),w.snapshot())
  const local=restored.market.snapshot()
  const gate=restored.player.nav.target
  assert.ok(V.Distance(gate.position,restored.player.position)<gate.radius+25)
  assert.ok(restored.player.fuel<100)
  assert.equal(restored.jump(),'')
  assert.equal(restored.system.id,'helios')
  assert.equal(restored.player.credits,before-gateFee)
  assert.ok(restored.jump())
  assert.ok(restored.buyPrice<restored.prices('solara').buy)
  const away=reload(restored)
  away.select(away.system.gates.find(g=>g.id==='gate-solara')!)
  const exit=away.player.nav.target
  const offset=away.player.position.subtract(exit.position)
  const heading=V.Forward().rotateByQuaternionToRef(away.player.flight.orientation,V.Zero())
  assert.ok(Math.abs(offset.length()-exit.radius-15)<.001)
  assert.ok(offset.normalize().equalsWithEpsilon(heading,.001))
  assert.ok(heading.equalsWithEpsilon(exit.position.negate().normalize(),.001))
  away.player.credits=0
  assert.ok(away.jump())
  away.player.credits=gateFee
  assert.equal(away.jump(),'')
  assert.deepEqual(away.market.snapshot(),{...local,stationCredits:local.stationCredits+gateFee})
})

test('surveys, rich mining and beacons survive a career change',()=>{
  const w=new World()
  w.select(w.system.signature)
  assert.equal(w.discovered,false)
  assert.equal(w.startWarp(),'')
  advance(w,5)
  assert.ok(w.discovered)
  w.player.nav.tactical=true
  w.mining=true
  advance(w,2)
  assert.equal(w.player.ore,1)
  w.bookmark()
  w.select(w.bookmarks[0])
  const active=new World(8)
  const nav=active.player.nav
  active.adopt(reload(w))
  assert.equal(active.player.nav,nav)
  assert.equal(nav.target,active.bookmarks[0])
  assert.ok(active.discovered)
  assert.deepEqual(active.snapshot(),w.snapshot())
})

test('docking continues on the same curve and restores the equipped ship',()=>{
  const w=new World()
  w.player.flight.toggleDock()
  advance(w,1)
  const next=reload(w)
  advance(next,15)
  assert.ok(next.player.flight.docked)
  assert.equal(next.player.equip('scanner'),'')
  const docked=reload(next)
  assert.equal(docked.player.sensorRange,450)
  assert.ok(docked.player.flight.docked)
})

test('bad save data is rejected and cannot displace a usable backup',()=>{
  const data=new Map<string,string>()
  const store=new Careers({getItem:key=>data.get(key)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)})
  const w=new World()
  store.save('auto',w,factory)
  w.player.credits=10
  store.save('auto',w,factory)
  store.save('1',w,factory)
  data.set('driftline.career.auto','{')
  assert.throws(()=>store.read('auto'))
  store.save('auto',w,factory)
  assert.equal(store.read('backup')!.world.player.credits,250)
  assert.equal(store.read('1')!.world.player.credits,10)
  const broken=w.snapshot()
  broken.player.nav.target='missing'
  assert.throws(()=>World.from(broken))
  store.discard('1')
  assert.equal(store.read('1'),null)
})
