import type {Scene} from '@babylonjs/core/scene'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder'
import {CreateTorus} from '@babylonjs/core/Meshes/Builders/torusBuilder'
import {CreateIcoSphere} from '@babylonjs/core/Meshes/Builders/icoSphereBuilder'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {Color3} from '@babylonjs/core/Maths/math.color'
import type {Entity,World} from './world/world.ts'
import {createGateSurface} from './gateSurface.ts'
import {gateFacing,type SystemSpec} from './world/galaxy.ts'

export function createLandmarks(scene:Scene,world:World){
  function paint(hex:string,lit=false){
    const material=new StandardMaterial(hex,scene)
    material.diffuseColor=Color3.FromHexString('#'+hex)
    if(lit)material.emissiveColor=material.diffuseColor
    return material
  }
  const steel=paint('32466b'),shell=paint('ccdde9'),light=paint('41f0ff',true)
  const mineral=paint('ffa944',true),rock=paint('745167')
  const gates:ReturnType<typeof buildGate>[]=[]
  function buildGate(){
    const root=new TransformNode('Jump gate',scene)
    for(const [diameter,thickness,material] of [[94,10,steel],[80,2,light],[108,1,mineral]] as const){
      const ring=CreateTorus('Ring',{diameter,thickness,tessellation:24},scene)
      ring.parent=root
      ring.rotation.x=Math.PI/2
      ring.material=material
    }
    for(const [width,height,depth,r,material] of [[11,18,16,50,shell],[8,6,18,54,steel],[6,2,19,54,light]] as const){
      const panel=CreateBox('Pylon',{width,height,depth},scene)
      panel.material=material
      for(let i=0;i<8;i++){
        const mesh=i?panel.createInstance('Pylon'):panel
        const angle=i*Math.PI/4
        mesh.parent=root
        mesh.rotation.z=angle
        mesh.position.set(-r*Math.sin(angle),r*Math.cos(angle),0)
      }
    }
    return {root,surface:createGateSurface(scene,root)}
  }

  const deposit=new TransformNode('Rich deposit',scene)
  const core=CreateIcoSphere('Ore',{radius:15,subdivisions:1,flat:true},scene)
  core.material=rock
  core.parent=deposit
  const vein=CreateIcoSphere('Crystal',{radius:5,subdivisions:1,flat:true},scene)
  vein.material=mineral
  for(let i=0;i<7;i++){
    const angle=i*Math.PI*2/7
    const shard=core.createInstance('Ore')
    shard.parent=deposit
    shard.scaling.set(.48,.4,.6)
    shard.position.set(15*Math.cos(angle),13*Math.sin(angle),i%2?7:-7)
    shard.rotation.set(i,angle,0)
    const crystal=i?vein.createInstance('Crystal'):vein
    crystal.parent=deposit
    crystal.scaling.set(.55,2,.48)
    crystal.position.set(9*Math.cos(angle),10*Math.sin(angle),i%2?-8:8)
    crystal.rotation.set(i%2?-.7:.7,0,angle-Math.PI/2)
  }
  let current:SystemSpec|undefined
  let time=0
  function sync(dt:number,pulse?:{gate:Entity,time:number}){
    if(current!==world.system){
      current=world.system
      while(gates.length<current.gates.length)gates.push(buildGate())
      gates.forEach(({root},i)=>{
        const gate=world.system.gates[i]
        root.setEnabled(!!gate)
        if(!gate)return
        root.name=gate.name
        root.position.copyFrom(gate.position)
        root.rotationQuaternion=gateFacing(gate)
      })
      deposit.position.copyFrom(current.signature.position)
    }
    time+=dt
    current.gates.forEach((gate,i)=>{
      gates[i].surface(time+i,pulse?.gate===gate?pulse.time:undefined)
    })
    deposit.setEnabled(world.discovered)
  }
  sync(0)
  return sync
}
