import {Vector3 as V} from '@babylonjs/core/Maths/math.vector.js'
import type {World} from '../world/world.ts'

export function system(host:HTMLElement,world:World):void{
  host.innerHTML=`
    <h3>System editor</h3>
    <div class="dev-row"><select aria-label="Site">
      <option value="cinder">${world.system.refinery} · Refinery</option>
      <option value="shale">${world.system.field} · Ore deposit</option>
    </select></div>
    <p>Position in metres · ±500 per axis</p>
    <div class="dev-row">
      ${['X','Y','Z'].map(axis=>`${axis} <input type="number" aria-label="${axis}" min="-500" max="500" step="1" required>`).join('')}
    </div>
    <p class="dev-row"><button type="button">Apply position</button><button type="button">Reset layout</button></p>
    <div role="status" style="color:#ffda99"></div>
    <h3>Trade routes · top view</h3>
    <svg viewBox="0 0 310 184" width="100%" aria-label="Trade routes in X and Z"></svg>
    <p>${world.system.station} is fixed. Layout edits are not saved.</p>`
  const select=host.querySelector('select')!
  const fields=Array.from(host.querySelectorAll('input'))
  const [apply,reset]=Array.from(host.querySelectorAll('button'))
  const status=host.querySelector<HTMLElement>('[role=status]')!
  const map=host.querySelector('svg')!
  const sites=['shale','cinder','kestrel'].map(id=>world.entities.find(e=>e.id===id)!)
  function refresh(message=''){
    const site=sites.find(s=>s.id===select.value)!
    const coords=site.position.asArray()
    fields.forEach((field,i)=>field.value=String(coords[i]))
    status.textContent=message
    const xs=sites.map(s=>s.position.x),zs=sites.map(s=>s.position.z)
    const left=Math.min(...xs),top=Math.max(...zs)
    const width=Math.max(...xs)-left,height=top-Math.min(...zs)
    const scale=Math.min(218/Math.max(1,width),135/Math.max(1,height))
    const points=sites.map((s,i)=>[155+(xs[i]-left-width/2)*scale,90+(top-zs[i]-height/2)*scale])
    map.innerHTML=`<rect width="310" height="184" fill="#041022"/>
      <polyline points="${points.join(' ')}" fill="none" stroke="#7199aa" stroke-dasharray="4 3"/>
      ${sites.map((s,i)=>`<g transform="translate(${points[i]})" fill="${s===site?'#ffbf6a':'#77f3e2'}">
        <circle r="5"/><text y="18" text-anchor="middle" font-size="11">${s.name}</text></g>`).join('')}`
  }
  select.onchange=()=>refresh()
  apply.onclick=()=>{
    if(!fields.every(field=>field.reportValidity()))return
    const [x,y,z]=fields.map(field=>field.valueAsNumber)
    if(world.moveSite(select.value,new V(x,y,z)))refresh('Position and routes updated.')
    else status.textContent='Keep 30 m clear between site boundaries.'
  }
  reset.onclick=()=>{world.resetLayout();refresh('Original layout restored.')}
  refresh()
}
