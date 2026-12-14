import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'
import {swift} from './equipment.ts'
import type {Entity} from './world.ts'
import type {Vessel} from './vessel.ts'

export type Action='mine'|'sell ore'|'buy metal'|'sell metal'
export const extractionTime=4
export const miningDuration=(site:Entity)=>site.kind==='signature'?2:extractionTime

const rates={
  solara:{ore:30,metal:60,demand:86,fuel:2},
  helios:{ore:24,metal:48,demand:70,fuel:1},
  vega:{ore:38,metal:74,demand:108,fuel:3},
  'frontier-mining':{ore:26,metal:53,demand:76,fuel:2},
  'frontier-trade':{ore:35,metal:71,demand:99,fuel:3},
  frontier:{ore:33,metal:65,demand:92,fuel:2}
}
const deliveryFee=20
const deliveryLimit=25
const tankStock=1000
const validCount=(n:number)=>Number.isSafeInteger(n)&&n>=0

export class Market {
  private field:Entity
  private refinery:Entity
  private station:Entity
  private stock=4
  private delivered=0
  private region='solara'
  private reserve=tankStock
  private get rates(){
    const id=this.region
    return Object.hasOwn(rates,id)?rates[id as keyof typeof rates]:rates.frontier
  }
  get buyPrice(){return this.rates.metal-Math.min(22,this.stock*2)}
  get salePrice(){return this.rates.demand-Math.min(20,this.delivered)}
  get fuelPrice(){return this.rates.fuel}
  get fuelStock(){return this.reserve}

  constructor(field:Entity,refinery:Entity,station:Entity){
    this.field=field
    this.refinery=refinery
    this.station=station
    this.reset()
  }

  setRegion(id:string){
    if(typeof id!=='string'||!id||id.length>128)throw new Error('Invalid market region')
    this.region=id
  }

  reset(){
    this.station.credits=50000
    this.refinery.credits=20000
    this.stock=4
    this.delivered=0
    this.reserve=tankStock
    this.sync()
  }

  snapshot(){
    return {region:this.region,stock:this.stock,delivered:this.delivered,fuelStock:this.reserve,
      stationCredits:this.station.credits!,refineryCredits:this.refinery.credits!}
  }

  restore(data:ReturnType<Market['snapshot']>){
    const {region,stock,delivered,fuelStock,stationCredits,refineryCredits}=data
    if(region!==this.region||![stock,delivered,stationCredits,refineryCredits].every(validCount)||
      !Number.isFinite(fuelStock)||fuelStock<0||fuelStock>tankStock)throw new Error('Invalid market data')
    this.stock=stock
    this.delivered=delivered
    this.reserve=fuelStock
    this.station.credits=stationCredits
    this.refinery.credits=refineryCredits
    this.sync()
  }

  private sync(){
    this.refinery.cargo=this.stock+' metal lots'
    this.station.cargo=this.delivered+' metal lots'
  }

  site(action:Action){
    return action==='mine'?this.field:action==='sell metal'?this.station:this.refinery
  }

  quote(ship:Vessel,action:Action,deposit?:Entity){
    const site=action==='mine'&&deposit?.kind==='signature'?deposit:this.site(action)
    const limit=site.radius+25
    const price=action==='mine'?0:action==='sell ore'?this.rates.ore:action==='buy metal'?this.buyPrice:this.salePrice
    const loading=action==='mine'||action==='buy metal'
    const reason=ship.flight.approaching?'Docking in progress'
      :V.DistanceSquared(ship.position,site.position)>limit*limit?'Approach within '+limit+' m'
      :loading&&ship.used>=ship.capacity?'Cargo full'
      :action==='buy metal'&&!this.stock?'Awaiting supply'
      :action==='buy metal'&&ship.credits<price?'Insufficient credits'
      :action==='sell ore'&&!ship.ore?'No ore to sell'
      :action==='sell metal'&&!ship.metal?'No metal to sell'
      :!loading&&(site.credits??0)<price?'Station funds depleted'
      :action!=='mine'&&!validCount((loading?site.credits!:ship.credits)+price)?'Credit limit reached'
      :!loading&&!validCount((action==='sell ore'?this.stock:this.delivered)+1)?'Stock limit reached':''
    return {action,price,reason}
  }

  trade(ship:Vessel,action:Action,quotedPrice:number){
    if(action==='mine')return false
    const offer=this.quote(ship,action)
    if(offer.reason||offer.price!==quotedPrice)return false
    const site=this.site(action)
    const payment=action==='buy metal'?offer.price:-offer.price
    ship.credits-=payment
    site.credits=(site.credits??0)+payment
    if(action==='sell ore'){
      ship.ore--
      this.stock++
    }else if(action==='buy metal'){
      ship.metal++
      this.stock--
    }else{
      ship.metal--
      this.delivered++
    }
    this.sync()
    return true
  }

  extract(ship:Vessel,dt:number,deposit?:Entity){
    const site=deposit?.kind==='signature'?deposit:this.field
    if(this.quote(ship,'mine',site).reason){
      ship.miningSeconds=0
      return false
    }
    if(ship.miningSite!==site.id){
      ship.miningSeconds=0
      ship.miningSite=site.id
    }
    ship.miningSeconds+=Math.max(0,Math.min(dt,.1))
    if(ship.miningSeconds+1e-9<miningDuration(site))return false
    ship.miningSeconds=0
    ship.ore++
    return true
  }

  fuelQuote(ship:Vessel,remote=false){
    const fee=remote?deliveryFee:0
    const limit=remote?deliveryLimit:swift.tank
    const budget=Math.floor(Math.max(0,ship.credits-fee)/this.fuelPrice)
    const amount=Math.min(limit,swift.tank-ship.fuel,this.reserve,budget)
    const cost=Math.ceil(amount*this.fuelPrice)+fee
    const reason=ship.flight.approaching?'Docking in progress'
      :!remote&&!ship.flight.docked?'Dock at the station to refuel'
      :remote&&ship.flight.docked?'Use station refuelling while docked'
      :ship.fuel>=swift.tank?'Tank full'
      :this.reserve<=0?'Fuel stock depleted'
      :amount<=0||ship.credits<cost?'Insufficient credits'
      :!validCount(this.station.credits!+cost)?'Credit limit reached':''
    return {amount,cost,fee,reason}
  }

  private supply(ship:Vessel,remote:boolean){
    const {amount,cost,reason}=this.fuelQuote(ship,remote)
    if(reason)return reason
    ship.credits-=cost
    this.station.credits!+=cost
    this.reserve-=amount
    ship.fuel+=amount
    return ''
  }

  refuel(ship:Vessel):string{return this.supply(ship,false)}
  assist(ship:Vessel):string{return this.supply(ship,true)}

  transferFuel(from:Vessel,to:Vessel,amount:number):string{
    if(from===to||!Number.isFinite(amount)||amount<=0)return 'Invalid transfer'
    if(from.flight.approaching||to.flight.approaching)return 'Docking in progress'
    const limit=from.radius+to.radius+25
    if(V.DistanceSquared(from.position,to.position)>limit*limit)return 'Move within '+limit+' m'
    if(amount>from.fuel)return 'Insufficient fuel'
    if(amount>swift.tank-to.fuel)return 'Not enough tank space'
    from.fuel-=amount
    to.fuel+=amount
    return ''
  }
}
