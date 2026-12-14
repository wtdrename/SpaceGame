import {cruise,type Flight} from './flight.ts'
import type {Navigation} from './navigation.ts'

type Controls={
  flight:()=>Flight
  nav:Navigation
  station:()=>Navigation["target"]
  warping:()=>boolean
  blocked:()=>boolean
  selectAt:(x?:number,y?:number)=>void
  tools:()=>void
  reset:()=>void
  resize:()=>void
}

export function bindInput(view:HTMLCanvasElement,api:Controls){
  const keys=new Set<string>()
  const {nav}=api
  const center=()=>api.flight().steer(0,0)
  const clear=()=>{keys.clear();center()}
  let freeCursor=false
  let originX=innerWidth/2,originY=innerHeight/2
  let recenter=false
  function setCursor(free:boolean){
    if(freeCursor===free)return
    freeCursor=free
    document.body.classList.toggle('freeCursor',free)
    center()
    // Releasing Ctrl over a contact must not steer towards the panel.
    recenter=!free
  }
  function switchMode(){
    if(api.warping())return
    const flight=api.flight()
    clear()
    nav.tactical=!nav.tactical
    setCursor(false)
    nav.order='stop'
    if(!nav.tactical){
      flight.setThrottle(Math.max(0,flight.speed))
    }
  }
  function dock(){
    if(api.warping())return
    clear()
    nav.select(api.station())
    nav.order='stop'
    api.flight().toggleDock()
  }
  function reset(){
    clear()
    api.reset()
  }
  document.getElementById('reset')!.onclick=reset
  document.getElementById('dock')!.onclick=dock
  document.getElementById('switch')!.onclick=switchMode
  document.getElementById('tools')!.onclick=api.tools
  window.onkeydown=e=>{
    if(e.key==='Control'&&!nav.tactical&&!api.blocked())return setCursor(true)
    if(api.blocked()||api.warping()||e.ctrlKey||e.altKey||e.metaKey)return
    if(e.target instanceof HTMLSelectElement&&e.code.startsWith('Arrow'))return
    if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
    if(e.repeat)return
    if(e.code==='KeyM')return switchMode()
    if(e.code==='KeyF')return dock()
    if(e.code==='KeyR')return reset()
    if(nav.tactical){
      if(e.code==='Space')nav.order='stop'
      return
    }
    if(e.code==='KeyT')return api.selectAt()
    keys.add(e.code)
    if(e.code==='Digit0')api.flight().setThrottle(0)
    if(e.code==='Digit1')api.flight().setThrottle(cruise)
  }
  window.onkeyup=e=>{
    keys.delete(e.code)
    if(e.key==='Control'&&!e.ctrlKey)setCursor(false)
  }
  window.onblur=()=>{setCursor(false);clear()}
  function pointAt(e:PointerEvent){
    if(freeCursor||api.blocked()||api.warping()||nav.tactical)return
    if(recenter){
      originX=e.clientX-e.movementX
      originY=e.clientY-e.movementY
      recenter=false
    }
    const x=e.clientX-originX
    const y=e.clientY-originY
    const radius=Math.hypot(x,y)
    const deadZone=document.getElementById('aim')!.offsetWidth/2
    if(radius<=deadZone)return center()
    const range=Math.max(1,Math.min(view.clientWidth,view.clientHeight)/2-deadZone)
    const gain=(radius-deadZone)/(radius*range)
    api.flight().steer(x*gain,y*gain)
  }
  view.onpointermove=pointAt
  view.onpointerdown=e=>{
    if(e.button!==0||api.blocked()||api.warping()||nav.tactical)return
    if(freeCursor)api.selectAt(e.clientX,e.clientY)
    else api.selectAt()
  }
  // Ctrl+wheel normally zooms the page. Keep scrolling inside the contacts list.
  const overview=document.getElementById('overview')!
  overview.onwheel=e=>{
    if(!freeCursor||!e.ctrlKey||api.blocked())return
    e.preventDefault()
    const unit=e.deltaMode===1?16:e.deltaMode===2?overview.clientHeight:1
    overview.scrollTop+=e.deltaY*unit
  }
  view.onwheel=e=>{
    if(freeCursor)return e.preventDefault()
    if(api.warping()||e.ctrlKey||nav.tactical||api.blocked())return
    e.preventDefault()
    const flight=api.flight()
    flight.setThrottle(flight.setSpeed-Math.sign(e.deltaY)*5)
  }
  function resetPointer(){
    originX=innerWidth/2
    originY=innerHeight/2
    center()
  }
  view.onpointerleave=view.onpointercancel=resetPointer
  window.onresize=()=>{api.resize();resetPointer()}
  return {keys,clear}
}
