import {World,gateFee,type Entity} from './world/world.ts'
import {Careers,factory,type Slot,type Paint} from './career.ts'
import {renderAtlas} from './atlas.ts'
import {renderOutfitting} from './outfitting.ts'
import {approachTime,exitTime,type createGateTransit} from './gateTransit.ts'
import './bridge.css'

type Panel='menu'|'map'|'ship'|'saves'
type Tools={open:boolean,paint:{snapshot:()=>Paint,restore:(data:Paint)=>void}}

export function createBridge(world:World,tools:Tools,clear:()=>void,resetCamera:()=>void,transit:ReturnType<typeof createGateTransit>){
  let animate:((dt:number)=>void)|undefined
  const dialog=document.createElement('dialog')
  dialog.id='bridge'
  dialog.setAttribute('aria-labelledby','bridgeTitle')
  document.body.append(dialog)
  const button=(id:string)=>document.getElementById(id) as HTMLButtonElement
  const notice=document.getElementById('notice')!
  let until=0,running=false,elapsed=0
  let panel:Panel='menu'
  let store:Careers|undefined
  try{store=new Careers(window.localStorage)}catch{/* A private browser may block storage. */}

  function inform(text:string){
    if(!text)return
    notice.hidden=false
    notice.textContent=text
    until=performance.now()+4000
  }

  function save(slot:'auto'|'1'|'2'|'3'='auto'){
    if(!running)return
    try{
      if(!store)throw Error()
      store.save(slot,world,tools.paint.snapshot())
      elapsed=0
      return true
    }catch{
      inform('Save failed · Check browser storage')
      return false
    }
  }

  function resume(){
    if(!running)return
    dialog.close()
    clear()
  }

  function start(next:World,paint:Paint){
    world.adopt(next)
    tools.paint.restore(paint)
    running=true
    resetCamera()
    resume()
    notice.hidden=true
    save()
  }

  function load(slot:Slot){
    try{
      const data=store?.read(slot)
      if(!data)throw Error()
      if(running&&!confirm('Replace the current session with this save?'))return
      start(data.world,data.paint)
    }catch{show('saves','Unable to open this save. Try the backup.')}
  }

  function show(next:Panel,message=''){
    clear()
    panel=next
    const title={menu:running?'Flight paused':'Driftline',map:'Navigation',ship:'Ship services',saves:'Local saves'}[panel]
    dialog.classList.toggle('wide',panel==='map')
    dialog.innerHTML=`
      <div class="bridge-head"><span>${world.system.name} / ${world.system.region}</span><button id="back">Esc · ${running?'Resume':'Back'}</button></div>
      <h2 id="bridgeTitle">${title}</h2><div class="pane"></div><div class="hint" role="status"></div>`
    button('back').hidden=!running&&panel==='menu'
    button('back').onclick=()=>running?resume():show('menu')
    const host=dialog.querySelector<HTMLElement>('.pane')!
    const hint=dialog.querySelector<HTMLElement>('.hint')!
    hint.textContent=message
    function add(label:string,action:()=>void,parent:HTMLElement=host){
      const b=document.createElement('button')
      b.textContent=label
      b.onclick=action
      parent.append(b)
      return b
    }
    if(panel==='menu'){
      let current=null,broken=false
      try{current=store?.read('auto')}catch{broken=true}
      if(running)add('Resume flight',resume).className='primary'
      else if(current)add('Continue · '+current.world.system.name+' / '+current.world.player.credits+' CR',()=>load('auto')).className='primary'
      const fresh=add('New game',()=>{
        if((running||current||broken)&&!confirm('Start a new career and replace the autosave? Manual saves will remain.'))return
        start(new World(crypto.getRandomValues(new Uint32Array(1))[0]),factory)
      })
      if(!running&&!current)fresh.className='primary'
      add(running?'Save / Load':'Load game',()=>show('saves')).disabled=!store
      if(running){
        add('Navigation map',()=>show('map')).disabled=world.warp.active
        add('Ship services',()=>show('ship'))
      }
      const guide=document.createElement('p')
      guide.textContent='M  Tactical view  ·  G  Star map  ·  H  Ship services  ·  F  Dock\nJ  Warp to target  ·  K  Free warp  ·  B  Save beacon'
      host.append(guide)
      if(!store)hint.textContent='Storage disabled. You can fly without saving.'
      if(broken)hint.textContent='Autosave unreadable. Open Load game to recover the backup.'
    }
    if(panel==='saves'){
      for(const slot of ['auto','backup','1','2','3'] as const){
        const line=document.createElement('div')
        line.className='save'
        host.append(line)
        let entry=null,invalid=false
        try{entry=store?.read(slot)}catch{invalid=true}
        const label=document.createElement('span')
        const name=slot==='auto'?'Autosave':slot==='backup'?'Previous autosave':'Slot '+slot
        label.textContent=name+'\n'+(entry?entry.world.system.name+' · '+entry.world.player.credits+' CR · '+
          new Date(entry.savedAt).toLocaleString('en-GB'):invalid?'Unreadable':'Empty')
        line.append(label)
        if(running&&slot!=='auto'&&slot!=='backup'){
          const manual=slot
          add('Save',()=>{
            if((entry||invalid)&&!confirm('Overwrite '+name+'?'))return
            show('saves',save(manual)?'Saved to '+name:'Could not save.')
          },line)
        }
        if(entry)add('Load',()=>load(slot),line)
        if(entry||invalid)add('Delete',()=>{
          if(!confirm('Delete '+name+'?'))return
          try{store?.discard(slot);show('saves')}catch{hint.textContent='Unable to delete this save.'}
        },line)
      }
      add('Main menu',()=>show('menu'))
    }
    if(panel==='map')renderAtlas(host,world,target=>{
      world.select(target)
      resume()
      inform('Target set · '+(target===world.system.signature&&!world.discovered?'Unknown signal':target.name)+' · J to warp')
    })
    if(panel==='ship')renderOutfitting(host,world,text=>{save();show('ship',text)})
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
  }

  function travel(free=false,contact?:Entity){
    clear()
    const {player,warp}=world
    if(contact)world.select(contact)
    const gate=player.nav.target
    if(!free&&!warp.active&&gate.kind==='gate'&&player.position.subtract(gate.position).length()<=gate.radius+25){
      const route=world.jumpRoute()
      if(typeof route==='string')return inform(route)
      // Manual flight already covered the approach. Cut straight to the exit.
      let time=contact?0:-approachTime
      let crossed=false
      dialog.className='transit'
      dialog.innerHTML='<span id="bridgeTitle"></span>'
      dialog.firstElementChild!.textContent=world.system.name+'  →  '+route.destination.spec.name
      dialog.showModal()
      animate=dt=>{
        time+=dt
        if(!crossed&&time>=0){
          crossed=true
          const error=world.jump()
          if(error){inform(error);time=exitTime}
          else{
            inform('Arrived in '+world.system.name+' · '+gateFee+' CR paid')
            save()
          }
        }
        if(time>=exitTime){
          animate=undefined
          transit.hide()
          resetCamera()
          resume()
          dialog.className=''
          delete dialog.dataset.phase
          return
        }
        dialog.dataset.phase=time<0?'entry':'exit'
        transit.draw(time<0?gate:route.exit,player.position,time)
      }
    }else inform(world.startWarp(free))
  }

  button('warp').onclick=()=>travel()
  button('freeWarp').onclick=()=>travel(true)
  button('menu').onclick=()=>show('menu')
  button('atlas').onclick=()=>show('map')
  button('hangar').onclick=()=>show('ship')
  dialog.oncancel=e=>{
    e.preventDefault()
    if(animate)return
    if(running)resume()
    else if(panel!=='menu')show('menu')
  }
  window.addEventListener('keydown',e=>{
    if(animate||tools.open||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
    if(dialog.open){
      if((panel==='map'&&e.code==='KeyG')||(panel==='ship'&&e.code==='KeyH'))resume()
      return
    }
    if(e.code==='Escape'){e.preventDefault();show('menu')}
    if(e.code==='KeyG'&&!world.warp.active)show('map')
    if(e.code==='KeyH')show('ship')
    if(e.code==='KeyB')inform(world.bookmark())
    if(e.code==='KeyJ'||e.code==='KeyK'||(e.code==='Space'&&world.warp.active)){
      e.preventDefault()
      e.stopImmediatePropagation()
      travel(e.code==='KeyK')
    }
  },true)
  window.addEventListener('pagehide',()=>save())
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&running&&!dialog.open)save()})
  show('menu')
  return {
    get open(){return dialog.open},
    get travelling(){return !!animate},
    update(dt:number,contact?:Entity){
      if(contact&&!tools.open&&!dialog.open)travel(false,contact)
      if(animate)return animate(dt)
      if(world.notice){inform(world.notice);world.notice=''}
      if(performance.now()>until)notice.hidden=true
      if(dialog.open||!running)return
      elapsed+=dt
      if(elapsed>=30){elapsed=0;save()}
    }
  }
}
