import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'
import {Vessel} from './vessel.ts'
import {createGalaxy,gateFacing} from './galaxy.ts'
import {LocalSystem} from './system.ts'
import {canDetect} from './sensors.ts'
import {resolveCollisions} from './collisions.ts'
import {Warp} from './warp.ts'

export type Entity = {
  id:string
  name:string
  kind:string
  position:V
  velocity:V
  radius:number
  activity:string
  credits?:number
  cargo?:string
}

const noKeys=new Set<string>()
const tick=1/120
export const gateFee=10

export class World {
  seed:number
  galaxy:ReturnType<typeof createGalaxy>
  private systems:Map<string,LocalSystem>
  private local:LocalSystem
  readonly player:Vessel
  warp=new Warp()
  private remainder=0
  private active:Vessel[]=[]
  mining=false
  notice=''
  get system(){return this.local.spec}
  get market(){return this.local.market}
  get entities(){return this.local.entities}
  get traffic(){return this.local.traffic}
  get bookmarks(){return this.local.bookmarks}
  get discovered(){return this.local.discovered}
  get buyPrice(){return this.market.buyPrice}
  get salePrice(){return this.market.salePrice}

  constructor(seed=1){
    this.seed=seed
    this.galaxy=createGalaxy(seed)
    this.systems=new Map(this.galaxy.map(spec=>[spec.id,new LocalSystem(spec)]))
    this.local=this.systems.get('solara')!
    this.player=new Vessel('Swift','player',this.local.station)
  }

  prices(id:string){
    const {market}=this.systems.get(id)!
    return {buy:market.buyPrice,sell:market.salePrice,fuel:market.fuelPrice}
  }

  moveSite(id:string,position:V){return this.local.moveSite(id,position)}
  resetLayout(){this.local.resetLayout()}

  reset(){
    this.local=this.systems.get('solara')!
    for(const system of this.systems.values())system.reset()
    const {player}=this
    player.metal=player.ore=0
    player.credits=250
    player.resetEquipment()
    this.warp=new Warp()
    this.remainder=0
    player.position.setAll(0)
    this.resetFlight()
  }

  resetFlight(){
    const {player}=this
    this.warp.cancel(player)
    this.mining=false
    const previous=player.position.clone()
    player.resetFlight()
    // Never use a control reset as a shortcut from deep space to the station.
    if(previous.length()>500)player.position.copyFrom(previous)
    player.nav.select(this.local.station)
  }

  bookmark(){
    if(this.bookmarks.length>=12)return 'All 12 beacons in this system are in use.'
    return this.local.bookmark(this.player.position).name+' saved in '+this.system.name
  }

  visible(entity:Entity){
    return entity===this.system.signature?this.discovered:canDetect(this.player,entity)
  }

  select(target:Entity){
    if(this.warp.active)return
    if(target instanceof Vessel&&!this.visible(target))return
    if(this.player.nav.target!==target){
      this.mining=false
      this.player.miningSeconds=0
    }
    this.player.nav.select(target)
  }

  startWarp(free=false){
    const {player,warp}=this
    if(warp.active){
      warp.cancel(player)
      return 'Warp disengaged'
    }
    const error=warp.start(player,free?undefined:player.nav.target,player.fuel<=0)
    if(!error){
      this.mining=false
      player.miningSeconds=0
      player.nav.order='stop'
    }
    return error
  }

  jumpRoute(){
    const {player,system}=this
    const gate=player.nav.target
    if(!system.gates.includes(gate))return 'Select a local jump gate.'
    if(this.warp.active||player.flight.docked||player.flight.approaching)return 'Finish your manoeuvre first.'
    if(V.Distance(player.position,gate.position)>gate.radius+25)return 'Approach the gate first.'
    if(player.credits<gateFee)return 'Insufficient credits for transit.'
    const destination=this.systems.get(gate.id.slice('gate-'.length))
    const exit=destination?.spec.gates.find(g=>g.id==='gate-'+system.id)
    if(!destination||!exit)return 'Route unavailable.'
    if(!Number.isSafeInteger(this.local.station.credits!+gateFee))return 'Credit limit reached.'
    return {gate,destination,exit}
  }

  jump(){
    const route=this.jumpRoute()
    if(typeof route==='string')return route
    const {destination,exit}=route
    const {player}=this
    player.credits-=gateFee
    this.local.station.credits=this.local.station.credits!+gateFee
    this.local=destination
    player.flight.stop()
    player.flight.orientation.copyFrom(gateFacing(exit))
    player.position.set(0,0,exit.radius+15).rotateByQuaternionToRef(player.flight.orientation,player.position)
    player.position.addInPlace(exit.position)
    this.mining=false
    player.miningSeconds=0
    player.nav.select(this.local.station)
    player.nav.order='stop'
    return ''
  }

  private advance(keys:ReadonlySet<string>){
    const {player,local,warp}=this
    const {flight,nav}=player
    const travelling=warp.active
    warp.update(player,tick)
    if(!travelling)flight.update(tick,keys,nav)
    this.active.length=0
    local.advanceTraffic(player.position,tick,this.active)
    if(!warp.active)this.active.push(player)
    const contact=resolveCollisions(this.active,this.entities,player)
    for(const ship of this.active)if(ship!==player)local.trade(ship,tick)

    if(!this.discovered&&canDetect(player,this.system.signature)){
      local.discovered=true
      this.notice='Survey complete · '+this.system.signature.name+' · Rich ore'
    }
    if(nav.target instanceof Vessel&&!this.visible(nav.target)&&!warp.active){
      nav.select(local.station)
      nav.order='stop'
      this.notice='Contact lost'
    }
    if(this.mining){
      const site=nav.target
      const valid=site===local.field||(this.discovered&&site===this.system.signature)
      if(!nav.tactical||!valid||warp.active||this.market.quote(player,'mine',site).reason||
        this.market.extract(player,tick,site))this.mining=false
    }
    if(!this.mining)player.miningSeconds=0
    player.activity=warp.active?'Warp':this.mining?'Mining':flight.docked?'Docked':flight.approaching?'Docking':nav.tactical?nav.order:'Manual'
    if(!travelling&&!nav.tactical)return contact
  }

  update(dt:number,keys:ReadonlySet<string>=noKeys){
    this.remainder+=Math.max(0,Math.min(dt,.1))
    while(this.remainder+1e-10>=tick){
      const contact=this.advance(keys)
      this.remainder=Math.max(0,this.remainder-tick)
      if(contact){
        this.remainder=0
        this.player.flight.stop()
        return contact
      }
    }
  }

  snapshot(){
    return {
      seed:this.seed,location:this.system.id,player:this.player.snapshot(),mining:this.mining,
      remainder:this.remainder,warp:this.warp.snapshot(),
      systems:Array.from(this.systems.values(),local=>local.snapshot())
    }
  }

  static from(data:ReturnType<World['snapshot']>){
    if(!Number.isSafeInteger(data.seed)||data.seed<0||data.seed>0xffffffff||typeof data.mining!=='boolean'||
      !Number.isFinite(data.remainder)||data.remainder<0||data.remainder>=tick)throw Error('Invalid simulation')
    const world=new World(data.seed)
    const local=world.systems.get(data.location)
    if(!local||!Array.isArray(data.systems)||data.systems.length!==world.systems.size)throw Error('Unknown galaxy')
    for(const [id,system] of world.systems){
      const entry=data.systems.find(s=>s.id===id)
      if(!entry)throw Error('Missing system')
      system.restore(entry)
    }
    world.local=local
    world.player.restore(data.player,[...world.entities,...world.bookmarks])
    world.warp.restore(data.warp)
    world.mining=data.mining
    world.remainder=data.remainder
    const {nav,flight}=world.player
    if(world.warp.active&&(flight.docked||flight.approaching||world.mining)||
      world.mining&&(!nav.tactical||!(nav.target===local.field||nav.target===local.spec.signature&&local.discovered)))
      throw Error('Conflicting orders')
    return world
  }

  // Commit a fully validated world while keeping the input and camera bindings alive.
  adopt(next:World){
    this.seed=next.seed
    this.galaxy=next.galaxy
    this.systems=next.systems
    this.local=next.local
    this.player.restore(next.player.snapshot(),[...this.entities,...this.bookmarks])
    this.warp=next.warp
    this.mining=next.mining
    this.remainder=next.remainder
    this.notice=''
  }
}
