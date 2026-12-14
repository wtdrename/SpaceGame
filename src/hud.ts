import {Vector3 as V,Matrix} from '@babylonjs/core/Maths/math.vector'
import {Viewport} from '@babylonjs/core/Maths/math.viewport'
import type {Scene} from '@babylonjs/core/scene'
import type {Entity,World} from './world/world.ts'
import {gateFee} from './world/world.ts'
import {miningDuration,type Market} from './world/market.ts'
import type {Navigation,Order} from './navigation.ts'
import {maxSpeed,type Flight} from './flight.ts'

const el=(id:string)=>document.getElementById(id)!
const orders:Order[]=['approach','orbit','keep range','stop']
const meters=(distance:number)=>Math.round(distance)+' M'

export function createHud(scene:Scene,world:World,nav:Navigation,issue:(order:Order)=>void){
  const {player}=world
  const trade=el('trade') as HTMLButtonElement
  const sellOre=el('sellOre') as HTMLButtonElement
  let orePrice=0
  let offer:ReturnType<Market['quote']>|null=null
  let vendor:Entity
  trade.onclick=()=>{
    if(world.warp.active||!offer||!nav.tactical||vendor!==nav.target)return
    if(offer.action==='mine')world.mining=!world.mining
    else world.market.trade(player,offer.action,offer.price)
  }
  sellOre.onclick=()=>{
    if(!world.warp.active&&nav.tactical&&nav.target===world.market.site('sell ore'))world.market.trade(player,'sell ore',orePrice)
  }
  const buttons=Array.from(document.querySelectorAll<HTMLButtonElement>('#orders button'))
  buttons.forEach((button,i)=>button.onclick=()=>issue(orders[i]))
  const clearance=el('clearance') as HTMLSelectElement
  clearance.onchange=()=>{nav.range=Number(clearance.value);clearance.blur()}
  let contacts:Entity[]=[]
  function makeRows(entities:Entity[]){
    el('contacts').replaceChildren()
    el('markers').replaceChildren()
    return entities.map(entity=>{
      const row=document.createElement('button')
      const range=document.createElement('span')
      row.textContent=entity===world.system.signature&&!world.discovered?'Unknown signal':entity.name
      row.append(range)
      el('contacts').append(row)
      const marker=document.createElement('button')
      marker.textContent=entity.kind==='gate'?'◎':entity.kind==='field'||entity.kind==='signature'?'△':entity.kind==='station'||entity.kind==='refinery'?'◇':'⌃'
      marker.title=row.firstChild!.textContent!
      marker.setAttribute('aria-label','Select '+marker.title)
      el('markers').append(marker)
      marker.onclick=row.onclick=()=>world.select(entity)
      return {entity,row,range,marker}
    })
  }
  let rows:ReturnType<typeof makeRows>=[]
  let surveyed=false
  const identity=Matrix.Identity()
  const viewport=new Viewport(0,0,innerWidth,innerHeight)
  function onScreen(entity:Entity){
    const p=V.Project(entity.position,identity,scene.getTransformMatrix(),viewport)
    if(p.z>=0&&p.z<=1&&p.x>=0&&p.x<=innerWidth&&p.y>=0&&p.y<=innerHeight)return p
  }
  function project(entity:Entity,element:HTMLElement,hidden:boolean){
    const p=hidden?undefined:onScreen(entity)
    element.hidden=!p
    if(!p)return
    element.style.left=p.x+'px'
    element.style.top=p.y+'px'
  }

  function contactAt(x=innerWidth/2,y=innerHeight/2,tolerance=innerHeight*.06){
    const camera=scene.activeCamera
    if(!camera||nav.tactical||world.warp.active||player.flight.docked||player.flight.approaching)return
    const focalLength=innerHeight*camera.getProjectionMatrix().m[5]/2
    let best:Entity|undefined
    let closest=Infinity
    for(const entity of world.entities){
      if(!world.visible(entity))continue
      const p=onScreen(entity)
      if(!p)continue
      const miss=Math.hypot(p.x-x,p.y-y)
      const radius=entity.radius*focalLength/V.Distance(camera.position,entity.position)
      if(miss>Math.max(tolerance,radius)||miss>=closest)continue
      best=entity
      closest=miss
    }
    return best
  }

  function selectAt(x?:number,y?:number){
    const contact=contactAt(x,y,x===undefined?undefined:16)
    if(contact)world.select(contact)
  }

  function updateHud(flight:Flight){
    const {position,approaching,docked,speed,braking,boost}=flight
    const {target,tactical,order}=nav
    const {market,entities,warp,system}=world
    const unknown=target===system.signature&&!world.discovered
    if(contacts!==entities||surveyed!==world.discovered){
      contacts=entities
      surveyed=world.discovered
      rows=makeRows(entities)
    }
    clearance.value=String(nav.range)
    const duration=miningDuration(target)
    vendor=target
    const action=target===market.site('mine')||target===system.signature&&world.discovered?'mine':target===market.site('buy metal')?'buy metal':
      target===market.site('sell metal')?'sell metal':null
    offer=!warp.active&&tactical&&action?market.quote(player,action,target):null
    el('market').hidden=!tactical
    if(tactical){
      el('balance').textContent=player.credits+' CR · HOLD '+player.used+'/'+player.capacity
      el('cargo').textContent='METAL '+player.metal+' · ORE '+player.ore
      el('stock').textContent=action==='mine'?target.name+' → '+system.refinery:offer?target.name+'  /  '+target.cargo:system.refinery+' → '+system.station
      trade.hidden=!offer
      trade.disabled=!offer||!!offer.reason||approaching
      if(offer)trade.textContent=action==='mine'
        ?world.mining?'Cancel · '+Math.floor(100*player.miningSeconds/duration)+'%':'Mine 1 ore · '+duration+' s'
        :(action==='buy metal'?'Buy':'Sell')+' 1 metal · '+offer.price+' CR'
      sellOre.hidden=warp.active||action!=='buy metal'||!player.ore
      const oreOffer=sellOre.hidden?null:market.quote(player,'sell ore')
      const oreReason=oreOffer?.reason??''
      if(oreOffer){
        orePrice=oreOffer.price
        sellOre.textContent='Sell 1 ore · '+orePrice+' CR'
      }
      sellOre.disabled=!!oreReason
      el('reason').textContent=warp.active?'Warp in progress':target.kind==='gate'?'J · Warp, then J to jump':unknown?'J · Warp to survey':oreReason||offer?.reason||(!offer?'Select a market to trade':'')
    }
    viewport.width=innerWidth
    viewport.height=innerHeight
    document.body.classList.toggle('tactical',tactical)
    el('overview').hidden=el('tacticalHelp').hidden=!tactical
    el('aim').hidden=el('manualHelp').hidden=tactical
    const candidate=contactAt()
    const hint=el('candidate')
    hint.hidden=!candidate||candidate===target
    if(candidate&&!hint.hidden){
      project(candidate,hint,false)
      hint.textContent='T · '+candidate.name.toUpperCase()
    }
    el('switch').textContent=tactical?'M · MANUAL':'M · TACTICAL'
    for(const {entity,row,range,marker} of rows){
      const selected=entity===target
      const hidden=!world.visible(entity)&&entity!==system.signature
      row.hidden=hidden
      row.disabled=warp.active
      marker.disabled=warp.active
      project(entity,marker,hidden||!tactical||selected||entity===system.signature&&!world.discovered)
      if(!tactical)continue
      row.setAttribute('aria-pressed',String(selected))
      range.textContent=meters(V.Distance(entity.position,position))
    }
    buttons.forEach((button,i)=>{
      button.disabled=warp.active||docked||approaching
      button.setAttribute('aria-pressed',String(!button.disabled&&order===orders[i]))
    })
    el('activity').textContent=unknown?'SIGNATURE / Warp to survey':target.kind.toUpperCase()+' / '+target.activity
    project(target,el('target'),docked&&target===entities[0])
    el('name').textContent=unknown?'UNKNOWN SIGNAL':target.name.toUpperCase()
    el('range').textContent=meters(V.Distance(position,target.position))
    el('speed').textContent=String(Math.round(speed))
    el('setSpeed').textContent=approaching||docked||tactical?'AUTO':'SET '+Math.round(flight.setSpeed)
    el('bar').style.width=Math.min(100,Math.abs(speed)/maxSpeed*100)+'%'
    el('mode').textContent=warp.active?(warp.emergency?'RESERVE':'WARP'):approaching?'APPROACH':docked?'DOCKED':tactical?order.toUpperCase():braking?'BRAKING':boost?'BOOST':'MANUAL'
    el('mode').classList.toggle('boost',boost)
    el('systemName').textContent=system.name.toUpperCase()
    el('fuel').textContent='FUEL '+player.fuel.toFixed(1)+'  /  '+player.credits+' CR'
    const nearby=!tactical&&!warp.active&&system.gates.find(g=>V.DistanceSquared(position,g.position)<250**2)
    const gateHelp=el('gateHelp')
    gateHelp.hidden=!nearby
    if(nearby)gateHelp.textContent=nearby.name.toUpperCase()+' · FLY THROUGH TO JUMP · '+gateFee+' CR'
    const jump=target.kind==='gate'&&V.Distance(position,target.position)<=target.radius+25
    el('warp').textContent=warp.active?'J · CANCEL':jump?'J · JUMP '+gateFee+' CR':player.fuel<=0?'J · RESERVE':'J · WARP'
    for(const id of ['warp','freeWarp','atlas','dock','switch']){
      const button=el(id) as HTMLButtonElement
      button.disabled=id==='warp'?docked||approaching:warp.active||id==='freeWarp'&&(docked||approaching)
    }
    el('dock').textContent=approaching?'F · CANCEL':docked?'F · UNDOCK':tactical?'F · DOCK AT '+system.station.toUpperCase():'F · AUTO DOCK'
  }
  return {updateHud,selectAt}
}
