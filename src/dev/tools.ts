import {SceneInstrumentation} from '@babylonjs/core/Instrumentation/sceneInstrumentation'
import type {Scene} from '@babylonjs/core/scene'
import type {Entity,World} from '../world/world.ts'
import type {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {designer} from './designer.ts'
import {assets} from './assets.ts'
import {system} from './system.ts'
import './tools.css'

interface ToolApi {
  scene: Scene
  world: World
  ship: TransformNode
  entities: () => readonly Entity[]
  select: (id:string) => void
  reset: () => void
  pause: (paused:boolean) => void
}

export function createTools(api:ToolApi){
  const panel=document.createElement('dialog')
  panel.id='devtools'
  panel.setAttribute('aria-label','Developer tools')
  panel.innerHTML=`
    <div class="dev-row"><h2>Driftline / Dev</h2>
      <button id="dev-pause">Pause</button><button id="dev-close">Esc ×</button>
    </div>
    <div id="dev-stats"></div>
    <nav id="dev-tabs" aria-label="Development tools"></nav>
    <div id="dev-live">
    <div class="dev-row"><h3>Entity inspector</h3><span id="dev-count"></span></div>
    <div class="dev-row">
      <select id="dev-entity" aria-label="Entity"></select><button id="dev-track">Target</button>
    </div>
    <dl id="dev-data"></dl>
    <h3>Console</h3>
    <div id="dev-log" role="log"></div>
    <form class="dev-row">
      <input id="dev-command" aria-label="Command" placeholder="Type help for commands" spellcheck="false" autocomplete="off" autofocus>
      <button>Run</button>
    </form></div>`
  document.body.append(panel)
  const get=(id:string)=>panel.querySelector<HTMLElement>('#dev-'+id)!
  const picker=get('entity') as HTMLSelectElement
  const input=get('command') as HTMLInputElement
  const track=get('track') as HTMLButtonElement
  const log=get('log')
  const engine=api.scene.getEngine()
  const tabs=get('tabs')
  const live=get('live')
  const market=document.createElement('div')
  const sections=[live,document.createElement('div'),document.createElement('div'),document.createElement('div'),market]
  const labels=['Live','Ship','Assets','System','Market']
  const paint=designer(sections[1],api.ship)
  const init=[
    ()=>{},
    ()=>{},
    ()=>assets(sections[2],api.scene),
    ()=>system(sections[3],api.world),
    ()=>{}
  ]
  function show(index:number){
    sections.forEach((section,i)=>{
      section.hidden=i!==index
      tabs.children[i].setAttribute('aria-pressed',String(index===i))
    })
    if(index===3||!sections[index].childElementCount)init[index]()
    refresh()
  }
  sections.forEach((section,i)=>{
    const button=document.createElement('button')
    button.textContent=labels[i]
    button.onclick=()=>show(i)
    tabs.append(button)
    if(i)panel.append(section)
    section.classList.add('dev-page')
  })
  market.id='dev-market'
  let instrumentation:SceneInstrumentation|undefined
  let paused=false, lastUpdate=-Infinity

  function print(message:string){
    const line=document.createElement('div')
    line.textContent=message
    log.append(line)
    if(log.childElementCount>50)log.firstElementChild?.remove()
    log.scrollTop=log.scrollHeight
  }
  function pause(value:boolean){
    paused=value
    api.pause(paused)
    get('pause').textContent=paused?'Resume':'Pause'
  }
  function inspect(){
    const entity=api.entities().find(e=>e.id===picker.value)
    const data=get('data')
    data.replaceChildren()
    track.disabled=!entity||entity.id==='player'
    if(!entity)return
    const {id,kind,position,velocity,activity,cargo,credits}=entity
    const fields={
      ID:id, Type:kind, Task:activity,
      'XYZ (m)':[position.x,position.y,position.z].map(n=>n.toFixed(1)).join('  '),
      Speed:velocity.length().toFixed(1)+' m/s',
      Cargo:cargo??'—', Credits:credits?.toLocaleString('en-US')??'—'
    }
    for(const [key,value] of Object.entries(fields)){
      const term=document.createElement('dt'), detail=document.createElement('dd')
      term.textContent=key
      detail.textContent=value
      data.append(term,detail)
    }
  }
  function refresh(){
    const entities=api.entities()
    if(picker.length!==entities.length||entities.some((e,i)=>picker.options[i].value!==e.id)){
      const selected=picker.value
      picker.replaceChildren(...entities.map(e=>new Option(e.name,e.id)))
      if(entities.some(e=>e.id===selected))picker.value=selected
    }
    get('count').textContent=entities.length+' entities'
    const memory=(performance as Performance & {memory?:{usedJSHeapSize:number}}).memory
    const heap=memory?' · '+Math.round(memory.usedJSHeapSize/1048576)+' MiB JS':''
    get('stats').textContent=Math.round(engine.getFps())+' FPS · '+engine.getDeltaTime().toFixed(1)+
      ' ms · '+(instrumentation?.drawCallsCounter.current??0)+' draws\n'+
      api.scene.getActiveMeshes().length+' active meshes'+heap
    if(!live.hidden)inspect()
    if(!market.hidden){
      market.textContent='METAL   /   1 LOT\n'+api.world.system.refinery+' '+api.world.buyPrice+' CR   →   '+api.world.system.station+' '+api.world.salePrice+' CR\n\n'+
        entities.filter(e=>e.credits!==undefined).map(e=>
          e.name.padEnd(10)+String(e.credits).padStart(6)+' CR   '+e.cargo).join('\n')
    }
  }
  function run(line:string){
    const [cmd,...args]=line.split(/\s+/)
    const name=args.join(' ').toLowerCase()
    switch(cmd.toLowerCase()){
      case 'help': return print('list · inspect <id> · target <id> · pause · resume · reset · clear')
      case 'list': return print(api.entities().map(e=>e.id+' / '+e.name).join('\n'))
      case 'inspect':
      case 'target': {
        const e=api.entities().find(item=>[item.id,item.name].some(v=>v.toLowerCase()===name))
        if(!e)return print('Unknown entity. Use list for IDs.')
        if(cmd.toLowerCase()==='target'){
          if(e.id==='player')return print('Choose an external contact.')
          api.select(e.id)
          print('Target set · '+e.name)
        }
        picker.value=e.id
        inspect()
        return
      }
      case 'pause': return pause(true)
      case 'resume': return pause(false)
      case 'reset': api.reset(); pause(false); refresh(); return print('Flight reset.')
      case 'clear': return log.replaceChildren()
      default: print('Unknown command. Type help.')
    }
  }
  live.querySelector('form')!.onsubmit=event=>{
    event.preventDefault()
    const line=input.value.trim()
    if(!line)return
    input.value=''
    print('› '+line)
    run(line)
    input.focus()
  }
  picker.onchange=inspect
  track.onclick=()=>run('target '+picker.value)
  get('pause').onclick=()=>pause(!paused)
  function close(){
    if(paused)pause(false)
    instrumentation?.dispose()
    instrumentation=undefined
    panel.close()
  }
  get('close').onclick=close
  panel.oncancel=event=>{event.preventDefault(); close()}
  function toggle(){
    if(panel.open)return close()
    instrumentation=new SceneInstrumentation(api.scene)
    panel.showModal()
    show(0)
    input.focus()
  }
  function shortcut(e:KeyboardEvent){
    if(!panel.open&&document.querySelector('dialog[open]'))return
    if(e.code!=='F2'&&!(panel.open&&e.code==='Escape'))return
    e.preventDefault()
    e.stopImmediatePropagation()
    if(!e.repeat)toggle()
  }
  print('Live telemetry · F2 or Esc to close. Closing resumes flight.')
  window.addEventListener('keydown',shortcut,true)
  api.scene.onDisposeObservable.addOnce(()=>{
    window.removeEventListener('keydown',shortcut,true)
    close()
    panel.remove()
  })
  return {
    toggle,paint,
    get open(){return panel.open},
    update(){
      if(!panel.open)return
      const now=performance.now()
      if(now-lastUpdate<250)return
      lastUpdate=now
      refresh()
    }
  }
}
