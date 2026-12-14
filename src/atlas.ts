import {Vector3 as V} from '@babylonjs/core/Maths/math.vector'
import {findRoute} from './world/galaxy.ts'
import {gateFee,type Entity,type World} from './world/world.ts'
import './atlas.css'

export function renderAtlas(host:HTMLElement,world:World,select:(target:Entity)=>void){
  const {galaxy,system,player}=world
  const chart=document.createElement('div')
  chart.className='atlas'
  host.append(chart)
  const points=[[80,113],[195,50],[195,175],[330,44],[485,44],[485,179],[330,179]]
  const links=galaxy.flatMap((s,i)=>s.gates.map(g=>{
    const j=galaxy.findIndex(t=>g.id==='gate-'+t.id)
    if(i>=j)return ''
    return `<line x1="${points[i][0]}" y1="${points[i][1]}" x2="${points[j][0]}" y2="${points[j][1]}"/>`
  })).join('')
  chart.innerHTML=`
    <div><h3>Galaxy / ${system.region}</h3>
    <svg viewBox="0 0 560 220" aria-label="Interstellar routes">
    <g stroke="#547b94" stroke-width="1.5">${links}</g>
    ${galaxy.map((s,i)=>`<g data-system="${s.id}" transform="translate(${points[i].join(' ')})" fill="${s===system?'#ffbf6a':s.region==='Core'?'#86f9ef':'#b8c5ff'}">
      <circle r="13" fill="#081727" stroke="currentColor"/><circle r="6"/>
      <text y="29" text-anchor="middle">${s.name}</text></g>`).join('')}
    </svg>
    <div class="prices"><span>Destination</span><span>Buy</span><span>Sell</span><span>Fuel</span></div>
    <div class="destinations"></div>
    <p>Metal per lot · Fuel per unit · ${gateFee} CR per gate</p>
    <div class="course" role="status">Choose a system to plot a route.</div></div>
    <div><h3>${system.name} / Local space</h3>
    <svg viewBox="-180 -105 360 210" aria-label="Local chart">
      <g fill="none" stroke="#264257"><circle r="45"/><circle r="90"/><path d="M-180 0H180 M0 -105V105"/></g>
    </svg><div class="locations"></div>
    <p>Select a destination, then press J to warp. Use B in flight to save your position.</p></div>`
  const choices=chart.querySelector('.destinations')!
  const course=chart.querySelector('.course')!
  for(const s of galaxy){
    const row=document.createElement('button')
    const prices=world.prices(s.id)
    row.className='prices'
    row.innerHTML=`<span>${s.name}${s===system?' ●':''}</span><span>${prices.buy}</span><span>${prices.sell}</span><span>${prices.fuel}</span>`
    row.onclick=()=>{
      const route=findRoute(galaxy,system,s)
      course.textContent=s.specialty+' · '+route.map(step=>step.name).join(' → ')+' · '+(route.length-1)*gateFee+' CR'
      const gate=system.gates.find(g=>g.id==='gate-'+route[1]?.id)
      if(!gate)return
      const set=document.createElement('button')
      set.textContent='Target '+gate.name
      set.onclick=()=>select(gate)
      course.append(set)
      set.scrollIntoView({block:'nearest'})
    }
    chart.querySelector('[data-system="'+s.id+'"]')!.addEventListener('click',()=>row.click())
    choices.append(row)
  }
  const svg=chart.querySelectorAll('svg')[1]
  const targets=[...world.entities.slice(0,3),...system.gates,system.signature,...world.bookmarks]
  const scale=88/Math.max(1,...[...targets,player].map(e=>e.position.length()))
  for(const [i,target] of [...targets,player].entries()){
    const name=target===system.signature&&!world.discovered?'Unknown signal':target.name
    const here=target===player
    const title=here?'You':name
    const color=here?'#ffbf6a':target.kind==='gate'?'#82fff3':'#d7e5ff'
    const marker=document.createElementNS(svg.namespaceURI,'g')
    marker.setAttribute('transform',`translate(${target.position.x*scale} ${-target.position.z*scale})`)
    marker.innerHTML=`<title>${title}</title><circle r="4" fill="${color}" stroke="#091525"/>`
    svg.append(marker)
    if(here)continue
    marker.addEventListener('click',()=>select(target))
    if(i>=3)marker.innerHTML+=`<text fill="${color}" font-size="9" y="-8" text-anchor="middle">${i+1}</text>`
    const row=document.createElement('button')
    row.textContent=(i+1)+' · '+name
    const distance=document.createElement('span')
    distance.textContent=Math.round(V.Distance(player.position,target.position))+' m'
    row.append(distance)
    row.onclick=()=>select(target)
    chart.querySelector('.locations')!.append(row)
  }
}
