import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'
import {createGalaxy,findRoute} from '../src/world/galaxy.ts'

test('a career seed recreates the frontier and keeps core systems unchanged',()=>{
  const original=createGalaxy(718)
  const restored=createGalaxy(718)
  const other=createGalaxy(112)
  assert.deepEqual(restored,original)
  assert.deepEqual(original.slice(0,3).map(s=>s.id),['solara','helios','vega'])
  assert.deepEqual(original.slice(0,3).map(s=>s.signature),other.slice(0,3).map(s=>s.signature))
  assert.notDeepEqual(original.slice(3),other.slice(3))
  original[0].gates[0].position.x+=1
  assert.notDeepEqual(restored[0].gates[0].position,original[0].gates[0].position)
})

test('portals are reciprocal, reachable and clear of every local landmark',()=>{
  for(let seed=0;seed<64;seed++){
    const galaxy=createGalaxy(seed)
    assert.equal(new Set(galaxy.map(s=>s.id)).size,galaxy.length)
    assert.equal(new Set(galaxy.map(s=>s.name)).size,galaxy.length)
    for(const s of galaxy){
      assert.ok(findRoute(galaxy,galaxy[0],s).length>0)
      const sites=[s.signature,...s.gates]
      assert.equal(new Set(sites.map(e=>e.id)).size,sites.length)
      for(const site of sites){
        const range=site.position.length()
        assert.ok(range>=2000&&range<=6000)
        for(const other of sites)if(site!==other){
          assert.ok(V.Distance(site.position,other.position)>site.radius+other.radius+1000)
        }
      }
      for(const gate of s.gates){
        const destination=galaxy.find(other=>gate.id==='gate-'+other.id)
        assert.ok(destination&&destination!==s)
        assert.ok(destination.gates.some(g=>g.id==='gate-'+s.id))
      }
    }
  }
})

test('course planning finds the shortest path and handles unreachable systems',()=>{
  const galaxy=createGalaxy(14)
  const [solara,helios,vega]=galaxy
  assert.deepEqual(findRoute(galaxy,helios,vega).map(s=>s.name),['Helios','Solara','Vega'])
  assert.deepEqual(findRoute(galaxy,vega,vega),[vega])
  assert.deepEqual(findRoute([helios,vega],helios,vega),[])
  assert.equal(findRoute(galaxy,solara,galaxy[3]).length,3)
})
