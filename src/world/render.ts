import type {Scene} from '@babylonjs/core/scene'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder'
import {CreateCylinder} from '@babylonjs/core/Meshes/Builders/cylinderBuilder'
import {CreateIcoSphere} from '@babylonjs/core/Meshes/Builders/icoSphereBuilder'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {Color3} from '@babylonjs/core/Maths/math.color'
import type {World} from './world.ts'
import {Vessel} from './vessel.ts'

export function createWorldRenderer(scene:Scene,world:World):()=>void{
  function paint(hex:string,lit=false){
    const m=new StandardMaterial(hex,scene)
    m.diffuseColor=Color3.FromHexString('#'+hex)
    if(lit)m.emissiveColor=m.diffuseColor
    return m
  }
  const steel=paint('344467'),shell=paint('c1d9e7'),ochre=paint('ed6619')
  const beacon=paint('ffb337',true),cool=paint('32faff',true),rock=paint('735873')
  const traffic=world.entities.slice(1,3+world.traffic.length).map((entity,index)=>{
    const root=new TransformNode(entity.id,scene)
    root.position.copyFrom(entity.position)
    function box(m:StandardMaterial,x:number,y:number,z:number,width:number,height:number,depth:number){
      const mesh=CreateBox(entity.id,{width,height,depth},scene)
      mesh.parent=root
      mesh.material=m
      mesh.position.set(x,y,z)
    }
    if(entity.kind==='refinery'){
      box(steel,0,0,0,42,7,18)
      for(const x of [-14,0,14]){
        const height=x?25:42
        const tank=CreateCylinder('silo',{height,diameter:11,tessellation:8},scene)
        tank.parent=root
        tank.position.x=x
        tank.material=x?shell:ochre
        tank.convertToFlatShadedMesh()
        box(steel,x,height/2,0,8,2,8)
        box(beacon,x,height/2+1.5,0,6,1,6)
        box(cool,x,0,-9.1,10,1,.5)
      }
    }else if(entity.kind==='field'){
      const ore=CreateIcoSphere('ore',{radius:12,flat:true,subdivisions:1},scene)
      ore.parent=root
      ore.material=rock
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3
        const shard=ore.createInstance('shard')
        shard.parent=root
        shard.position.set(13*Math.cos(a),8*Math.sin(a),i%2?6:-5)
        shard.scaling.set(.5,.4,.6)
        shard.rotation.x=a
        box(beacon,9*Math.cos(a),7*Math.sin(a),-10,1,2,3)
      }
    }else{
      const miner=entity.kind==='miner'
      box(steel,0,0,0,2.4,1.8,7)
      box(shell,0,.7,1.8,2,1.3,2.8)
      for(const s of [-1,1]){
        box(miner?ochre:shell,s*1.9,0,miner?0.7:0,1.4,miner?1:2.4,5.6)
        box(miner?beacon:cool,s*1.9,.1,miner?-2.2:-2.9,1,.7,.3)
      }
    }
    return {index,root}
  })
  return ()=>{
    for(const {index,root} of traffic){
      const entity=world.entities[index+1]
      root.position.copyFrom(entity.position)
      if(entity instanceof Vessel)root.rotationQuaternion=entity.flight.orientation
    }
  }
}
