import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'
import {Market,type Action} from './market.ts'
import {Vessel} from './vessel.ts'
import type {SystemSpec} from './galaxy.ts'
import type {Entity} from './world.ts'

function site(id:string,name:string,kind:string,position:V,radius:number,activity:string):Entity{
  return {id,name,kind,position,velocity:V.Zero(),radius,activity}
}

const noKeys=new Set<string>()
function job(ship:Vessel):Action{
  if(ship.kind==='miner')return ship.ore?'sell ore':'mine'
  return ship.metal?'sell metal':'buy metal'
}

function vector(data:number[]){
  if(!Array.isArray(data)||data.length!==3||!data.every(Number.isFinite))throw Error('Invalid vector')
  return V.FromArray(data)
}

// Entity identifiers are local to a system. Only the player travels between systems.
export class LocalSystem {
  readonly spec:SystemSpec
  readonly station:Entity
  readonly refinery:Entity
  readonly field:Entity
  readonly traffic:Vessel[]
  readonly entities:Entity[]
  readonly market:Market
  readonly bookmarks:Entity[]=[]
  private suspended=new Map<Vessel,V>()
  private nextDecision=new Map<Vessel,number>()
  private defaultLayout:{site:Entity,position:V}[]
  discovered=false

  constructor(spec:SystemSpec){
    this.spec=spec
    this.station=site('kestrel',spec.station,'station',new V(77,23,258),46,'Trading hub')
    this.refinery=site('cinder',spec.refinery,'refinery',new V(-99,4,236),30,'Refining ore')
    this.field=site('shale',spec.field,'field',new V(-65,-43,125),21,'Ore deposit')
    this.defaultLayout=[this.refinery,this.field].map(site=>({site,position:site.position.clone()}))
    const names=spec.id==='solara'?['Mica','Flint','Atlas','Relay']:['Iris','Talc','Kite','Echo'].map(n=>n+' '+spec.name)
    this.traffic=names.map((name,i)=>new Vessel(name,i<2?'miner':'hauler',this.station))
    this.entities=[this.station,this.refinery,this.field,...this.traffic,...spec.gates,spec.signature]
    this.market=new Market(this.field,this.refinery,this.station)
    this.market.setRegion(spec.region==='Frontier'?'frontier-'+spec.specialty.toLowerCase():spec.id)
    this.reset()
  }

  moveSite(id:string,position:V){
    const target=[this.refinery,this.field].find(entry=>entry.id===id)
    if(!target||!position.asArray().every(n=>Number.isFinite(n)&&Math.abs(n)<=500))return false
    for(const other of [this.station,this.refinery,this.field]){
      if(other!==target&&V.Distance(position,other.position)<target.radius+other.radius+30)return false
    }
    target.position.copyFrom(position)
    return true
  }

  resetLayout(){
    for(const {site,position} of this.defaultLayout)site.position.copyFrom(position)
  }

  private route(ship:Vessel){
    const action=job(ship)
    return action==='mine'?'Outbound to belt':action==='sell ore'?'Delivering ore':
      action==='buy metal'?'Outbound to refinery':'Supplying '+this.station.name
  }

  reset(){
    this.market.reset()
    this.suspended.clear()
    this.nextDecision.clear()
    this.discovered=false
    this.bookmarks.length=0
    this.traffic.forEach((ship,i)=>{
      ship.metal=ship.ore=0
      ship.credits=500
      ship.resetEquipment()
      ship.resetFlight()
      const miner=ship.kind==='miner'
      const from=miner?this.field:this.refinery
      const to=miner?this.refinery:this.station
      ship.position.copyFrom(V.Lerp(from.position,to.position,i%2 ? .78 : .4))
      ship.position.y+=i%2?12:-12
      ship.nav.tactical=true
      ship.nav.range=i%2?20:10
      ship.activity=this.route(ship)
    })
  }

  advanceTraffic(position:V,dt:number,active:Vessel[]){
    for(const ship of this.traffic){
      if(V.DistanceSquared(ship.position,position)>1000**2){
        if(!this.suspended.has(ship))this.suspended.set(ship,ship.velocity.clone())
        ship.velocity.setAll(0)
        ship.activity='Suspended'
        continue
      }
      const previous=this.suspended.get(ship)
      if(previous){
        ship.velocity.copyFrom(previous)
        this.suspended.delete(ship)
      }
      const target=this.market.site(job(ship))
      ship.nav.select(target)
      ship.nav.command('keep range',ship.position)
      ship.flight.update(dt,noKeys,ship.nav)
      active.push(ship)
    }
  }

  trade(ship:Vessel,dt:number){
    const wait=this.nextDecision.get(ship)??0
    if(wait>0){
      this.nextDecision.set(ship,Math.max(0,wait-dt))
      return
    }
    const action=job(ship)
    const target=this.market.site(action)
    const offer=this.market.quote(ship,action)
    if(offer.reason){
      ship.miningSeconds=0
      const travelling=V.DistanceSquared(ship.position,target.position)>(target.radius+25)**2
      ship.activity=travelling?this.route(ship):offer.reason
      if(!travelling)this.nextDecision.set(ship,2)
      return
    }
    if(action==='mine'){
      ship.activity='Mining'
      this.market.extract(ship,dt)
    }else{
      this.market.trade(ship,action,offer.price)
    }
    if(job(ship)!==action)ship.activity=this.route(ship)
  }

  bookmark(position:V){
    if(this.bookmarks.length>=12)throw Error('Bookmark limit reached')
    const n=this.bookmarks.length+1
    const mark=site('mark-'+n,'Beacon '+String(n).padStart(2,'0'),'bookmark',position.clone(),0,'Saved coordinates')
    this.bookmarks.push(mark)
    return mark
  }

  snapshot(){
    return {
      id:this.spec.id,market:this.market.snapshot(),discovered:this.discovered,
      bookmarks:this.bookmarks.map(mark=>mark.position.asArray()),
      traffic:this.traffic.map(ship=>({
        id:ship.id,state:ship.snapshot(),wait:this.nextDecision.get(ship)??0,
        suspended:this.suspended.get(ship)?.asArray()??null
      }))
    }
  }

  restore(data:ReturnType<LocalSystem['snapshot']>){
    if(data.id!==this.spec.id||typeof data.discovered!=='boolean'||!Array.isArray(data.bookmarks)||
      !Array.isArray(data.traffic)||data.traffic.length!==this.traffic.length)throw Error('Invalid system')
    this.market.restore(data.market)
    this.discovered=data.discovered
    for(const p of data.bookmarks)this.bookmark(vector(p))
    for(const ship of this.traffic){
      const entry=data.traffic.find(item=>item.id===ship.id)
      if(!entry||!Number.isFinite(entry.wait)||entry.wait<0||entry.wait>2)throw Error('Invalid pilot')
      ship.restore(entry.state,this.entities)
      if(entry.suspended!==null)this.suspended.set(ship,vector(entry.suspended))
      this.nextDecision.set(ship,entry.wait)
    }
  }
}
