import {Vector3 as V,Quaternion as Q} from '@babylonjs/core/Maths/math.vector.js'
import type {Entity} from './world.ts'

export type SystemSpec={
  id:string
  name:string
  region:string
  specialty:string
  station:string
  refinery:string
  field:string
  gates:Entity[]
  signature:Entity
}

// The front of each gate faces the local trade lanes.
export function gateFacing(gate:Entity){
  const {x,y,z}=gate.position
  return Q.RotationYawPitchRoll(Math.atan2(-x,-z),Math.atan2(y,Math.hypot(x,z)),0)
}

function landmark(id:string,name:string,kind:string,position:V,radius:number,activity:string):Entity{
  return {id,name,kind,position,velocity:V.Zero(),radius,activity}
}

export function createGalaxy(seed:number):SystemSpec[]{
  let state=seed>>>0
  function random(){
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return state/4294967296
  }
  function system(id:string,name:string,region:string,specialty:string,station:string,refinery:string,field:string,deposit:string):SystemSpec{
    const signature=landmark('signal',deposit,'signature',V.Zero(),25,'Rich ore deposit')
    return {id,name,region,specialty,station,refinery,field,gates:[],signature}
  }
  const solara=system('solara','Solara','Core','Industrial','Kestrel','Cinder','Shale Belt','Ember Vein')
  const helios=system('helios','Helios','Core','Mining','Beacon','Foundry','Ash Belt','Sunfall Vein')
  const vega=system('vega','Vega','Core','Trade','Exchange','Meridian','Pearl Belt','Opal Vein')
  const roots=['Ner','Syl','Arc','Tal','Vyr','Kor','Mir','Rin']
  const frontier=Array.from({length:4},(_,i)=>{
    const root=roots.splice(Math.floor(random()*roots.length),1)[0]
    const name=root+['is','on','ia','os'][Math.floor(random()*4)]
    return system('frontier-'+(i+1),name,'Frontier',random()<.5?'Mining':'Trade',
      name+' Port',name+' Works',name+' Belt',name+' Vein')
  })
  const systems=[solara,helios,vega,...frontier]

  function connect(a:SystemSpec,b:SystemSpec){
    a.gates.push(landmark('gate-'+b.id,b.name+' Gate','gate',V.Zero(),62,'Jump to '+b.name))
    b.gates.push(landmark('gate-'+a.id,a.name+' Gate','gate',V.Zero(),62,'Jump to '+a.name))
  }
  connect(solara,helios)
  connect(solara,vega)
  connect(helios,frontier[0])
  connect(vega,frontier[3])
  for(let i=0;i<frontier.length;i++)connect(frontier[i],frontier[(i+1)%frontier.length])
  const shortcut=Math.floor(random()*2)
  connect(frontier[shortcut],frontier[shortcut+2])

  // Separate approach corridors angularly, keeping the central trade lanes clear.
  for(const [index,s] of systems.entries()){
    const core=s.region==='Core'
    const start=core?.8+index*2:random()*Math.PI*2
    const sites=[...s.gates,s.signature]
    sites.forEach((site,i)=>{
      const angle=start+2*Math.PI*i/sites.length
      const r=core?2600+index*330+i*550:2300+random()*3300
      const height=core?(i%2?180:-240):random()*1100-550
      site.position.set(Math.sin(angle)*r,height,Math.cos(angle)*r)
    })
  }
  return systems
}

// Each gate costs one jump. A breadth-first search gives the cheapest route.
export function findRoute(galaxy:SystemSpec[],from:SystemSpec,to:SystemSpec):SystemSpec[]{
  const visited=new Set([from.id])
  const queue=[[from]]
  for(const path of queue){
    const last=path[path.length-1]
    if(last.id===to.id)return path
    for(const gate of last.gates){
      const next=galaxy.find(s=>gate.id==='gate-'+s.id)
      if(!next||visited.has(next.id))continue
      visited.add(next.id)
      queue.push([...path,next])
    }
  }
  return []
}
