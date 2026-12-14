import {modules,swift} from './world/equipment.ts'
import type {World} from './world/world.ts'

export function renderOutfitting(host:HTMLElement,world:World,refresh:(message:string)=>void){
  const {player,market,warp,system}=world
  const remote=!player.flight.docked
  const {amount,cost,fee,reason}=market.fuelQuote(player,remote)
  host.innerHTML=`
    <h3>Swift / ${player.credits} CR</h3>
    <p>Hold ${player.used} / ${player.capacity} · Sensors ${player.sensorRange} m · Reserve drive ${Math.floor(warp.energy)}%</p>
    <h3>Warp fuel · ${player.fuel.toFixed(2)} / ${swift.tank}</h3>
    <p>${system.station} · ${market.fuelPrice} CR per unit · ${market.fuelStock.toFixed(1)} in stock</p>
    <p>${remote?'Remote delivery costs '+fee+' CR plus fuel, up to 25 units.':'Station refuelling available.'}
    With an empty tank, J and K engage the rechargeable reserve drive.</p>
    <button id="supply">${remote?'Call fuel tender':'Refuel'}${reason?'':' · '+amount.toFixed(2)+' units / '+cost+' CR'}</button>
    <p>${reason}</p>
    <h3>Equipment / 1 slot</h3>
    <p>Dock at ${system.station} to change modules for free.</p>
    <div class="modules"></div>`
  const supply=host.querySelector('button')!
  supply.disabled=!!reason||warp.active
  supply.onclick=()=>refresh((remote?market.assist(player):market.refuel(player))||'Fuel received')
  for(const [id,module] of Object.entries(modules)){
    const button=document.createElement('button')
    button.disabled=remote||player.module===id
    button.textContent=module.name+' · '+module.description+(player.module===id?' · Installed':'')
    button.onclick=()=>refresh(player.equip(id)||module.name+' installed')
    host.querySelector('.modules')!.append(button)
  }
}
