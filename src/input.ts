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
  function switchMode(){
    if(api.warping())return
    const flight=api.flight()
    clear()
    nav.tactical=!nav.tactical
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
  window.onkeyup=e=>keys.delete(e.code)
  window.onblur=clear
  function pointAt(e:PointerEvent){
    if(api.blocked()||api.warping()||nav.tactical)return
    const bounds=view.getBoundingClientRect()
    const x=e.clientX-bounds.left-bounds.width/2
    const y=e.clientY-bounds.top-bounds.height/2
    const radius=Math.hypot(x,y)
    const deadZone=document.getElementById('aim')!.offsetWidth/2
    if(radius<=deadZone)return center()
    const range=Math.max(1,Math.min(bounds.width,bounds.height)/2-deadZone)
    const gain=(radius-deadZone)/(radius*range)
    api.flight().steer(x*gain,y*gain)
  }
  view.onpointermove=pointAt
  view.onpointerdown=e=>{
    pointAt(e)
    if(e.button===0&&!api.blocked()&&!api.warping()&&!nav.tactical)api.selectAt(e.clientX,e.clientY)
  }
  view.onwheel=e=>{
    if(api.warping()||e.ctrlKey||nav.tactical||api.blocked())return
    e.preventDefault()
    const flight=api.flight()
    flight.setThrottle(flight.setSpeed-Math.sign(e.deltaY)*5)
  }
  view.onpointerleave=view.onpointercancel=center
  window.onresize=()=>{api.resize();center()}
  return {keys,clear}
}
