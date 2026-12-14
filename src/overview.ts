import {Vector3 as V} from '@babylonjs/core/Maths/math.vector'
import type {Entity,World} from './world/world.ts'
import './overview.css'

const columns=['Name','Type','Distance'] as const
type Column=typeof columns[number]
function write(node:HTMLElement,text:string){
  if(node.textContent!==text)node.textContent=text
}

export function createOverview(world:World){
  const list=document.getElementById('contacts')!
  const tools=document.createElement('div')
  tools.className='ov-tools'
  tools.innerHTML=`
    <div class="ov-columns" role="group" aria-label="Sort contacts">
      ${columns.map(label=>`<button>${label}</button>`).join('')}
    </div>`
  list.before(tools)
  const headings=tools.querySelectorAll('.ov-columns button')
  let column:Column='Distance'
  let ascending=true
  let forceSort=true
  function controls(){
    headings.forEach((btn,i)=>{
      const active=column===columns[i]
      const order=ascending?'ascending':'descending'
      btn.setAttribute('aria-label','Sort by '+columns[i]+(active?', currently '+order:''))
      btn.setAttribute('data-sort',active?order:'')
    })
    forceSort=true
    list.scrollTop=0
  }
  headings.forEach((button,i)=>button.addEventListener('click',()=>{
    ascending=columns[i]===column?!ascending:true
    column=columns[i]
    controls()
  }))
  controls()

  function makeRow(entity:Entity){
    const unknown=entity===world.system.signature&&!world.discovered
    const name=unknown?'Unknown signal':entity.name
    const kind=unknown?'signal':entity.kind
    const type=kind==='signature'?'Deposit':kind==='bookmark'?'Beacon':kind[0].toUpperCase()+kind.slice(1)
    const button=document.createElement('button')
    button.innerHTML='<span class="ov-name"></span><span class="ov-type"></span><span class="ov-range"></span>'
    button.querySelector('.ov-name')!.textContent=name
    button.querySelector('.ov-type')!.textContent=type
    const range=button.querySelector<HTMLElement>('.ov-range')!
    button.onclick=()=>world.select(entity)
    return {entity,name,type,button,range,distance:0}
  }
  type Row=ReturnType<typeof makeRow>
  const compare=(a:Row,b:Row)=>{
    const difference=column==='Distance'?a.distance-b.distance:
      column==='Type'?a.type.localeCompare(b.type):a.name.localeCompare(b.name)
    return (ascending?difference:-difference)||a.name.localeCompare(b.name)
  }

  let rows:Row[]=[]
  let system:Entity[]|undefined
  let surveyed=false,nextSort=0
  return ()=>{
    const {entities,player,discovered,bookmarks}=world
    const {tactical,target}=player.nav
    if(system!==entities||surveyed!==discovered||rows.length!==entities.length+bookmarks.length){
      if(system!==entities)controls()
      system=entities
      surveyed=discovered
      rows=[...entities,...bookmarks].map(makeRow)
      list.replaceChildren(...rows.map(r=>r.button))
      forceSort=true
    }
    for(const row of rows){
      const {entity,button}=row
      if(button.disabled!==world.warp.active)button.disabled=world.warp.active
      const selected=String(entity===target)
      if(button.getAttribute('aria-pressed')!==selected)button.setAttribute('aria-pressed',selected)
      row.distance=V.Distance(entity.position,player.position)
      write(row.range,row.distance>=1000?(row.distance/1000).toFixed(2)+' km':
        Math.round(row.distance)+(tactical?' m':' M'))
    }
    // Avoid moving a contact under the cursor while the pilot selects it.
    const now=performance.now()
    if(!forceSort&&(column!=='Distance'||now<nextSort||list.matches(':hover')||list.querySelector(':focus-visible')))return
    forceSort=false
    nextSort=now+500
    rows.sort(compare)
    rows.forEach(({button},i)=>{
      if(list.children[i]!==button)list.insertBefore(button,list.children[i])
    })
  }
}
