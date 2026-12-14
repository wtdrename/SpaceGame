import {Flight} from '../flight.ts'
import {Navigation} from '../navigation.ts'
import {isModule,modules,swift,type ModuleId} from './equipment.ts'
import {miningDuration} from './market.ts'
import type {Entity} from './world.ts'

export class Vessel implements Entity {
  readonly id:string
  readonly radius=4
  private installed:ModuleId='standard'
  fuel=swift.tank
  readonly nav:Navigation
  flight:Flight
  activity='Idle'
  credits=250
  ore=0
  metal=0
  miningSeconds=0
  miningSite=''
  private port:Entity
  readonly name:string
  readonly kind:string

  constructor(name:string,kind:string,port:Entity){
    this.name=name
    this.kind=kind
    this.id=kind==='player'?'player':name.toLowerCase()
    this.port=port
    this.nav=new Navigation(port)
    this.flight=new Flight(port.position)
  }

  get position(){return this.flight.position}
  get velocity(){return this.flight.velocity}
  get module(){return this.installed}
  get capacity(){return swift.capacity+modules[this.installed].extraCargo}
  get sensorRange(){return swift.sensorRange*modules[this.installed].sensors}
  get used(){return this.ore+this.metal}
  get cargo(){return this.used?this.ore+' ore · '+this.metal+' metal':'Empty'}

  private install(id:ModuleId){
    this.installed=id
    this.flight.acceleration=modules[id].acceleration
  }

  equip(id:string):string{
    if(!this.flight.docked)return 'Dock at the station to change modules'
    if(!isModule(id))return 'Unknown module'
    if(this.used>swift.capacity+modules[id].extraCargo)return 'Unload excess cargo first'
    this.install(id)
    return ''
  }

  resetEquipment(){
    this.fuel=swift.tank
    this.install('standard')
  }

  snapshot(){
    const {id,activity,credits,ore,metal,fuel,module,miningSeconds,miningSite,flight,nav}=this
    return {id,hull:swift.id,activity,credits,ore,metal,fuel,module,miningSeconds,
      miningSite:miningSeconds?miningSite:'',flight:flight.snapshot(),
      nav:{target:nav.target.id,tactical:nav.tactical,order:nav.order,range:nav.range,axis:nav.orbitAxis}}
  }

  restore(data:ReturnType<Vessel['snapshot']>,entities:Entity[]):void{
    const {id,hull,activity,credits,ore,metal,fuel,module,miningSeconds,miningSite,nav}=data
    if(id!==this.id||hull!==swift.id||!isModule(module)||
      typeof activity!=='string'||activity.length>128||
      ![ore,metal,credits].every(n=>Number.isSafeInteger(n)&&n>=0)||
      ore+metal>swift.capacity+modules[module].extraCargo||
      !Number.isFinite(fuel)||fuel<0||fuel>swift.tank)throw new Error('Invalid vessel data')
    const target=entities.find(e=>e.id===nav.target)
    if(!target||target===this||typeof nav.tactical!=='boolean'||
      !['stop','approach','orbit','keep range'].includes(nav.order)||
      !Number.isFinite(nav.range)||nav.range<0||nav.range>10000||
      !['x','y'].includes(nav.axis))throw new Error('Invalid navigation data')
    const deposit=entities.find(e=>e.id===miningSite)
    if(!Number.isFinite(miningSeconds)||miningSeconds<0||
      (miningSeconds===0?miningSite!=='':!deposit||!['signature','field'].includes(deposit.kind)||
        miningSeconds>=miningDuration(deposit)))
      throw new Error('Invalid extraction progress')
    this.flight.restore(data.flight)
    this.install(module)
    this.activity=activity
    this.credits=credits
    this.ore=ore
    this.metal=metal
    this.fuel=fuel
    this.miningSeconds=miningSeconds
    this.miningSite=miningSite
    this.nav.select(target)
    this.nav.tactical=nav.tactical
    this.nav.order=nav.order
    this.nav.range=nav.range
    this.nav.orbitAxis=nav.axis
  }

  resetFlight(){
    const previous=this.position
    this.flight=new Flight(this.port.position)
    this.flight.acceleration=modules[this.installed].acceleration
    // Resetting the controls cannot transport freight.
    if(this.used)this.position.copyFrom(previous)
    this.nav.tactical=false
    this.nav.order='stop'
    this.nav.select(this.port)
    this.miningSeconds=0
    this.miningSite=''
  }
}
