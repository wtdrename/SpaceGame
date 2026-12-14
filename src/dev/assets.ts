import type {Scene} from '@babylonjs/core/scene'
import type {AbstractMesh} from '@babylonjs/core/Meshes/abstractMesh'
import '@babylonjs/core/Rendering/boundingBoxRenderer'

// Count placed geometry, including every instance of a shared mesh.
function catalogue(scene:Scene){
  const groups=new Map<string,AbstractMesh[]>()
  for(const mesh of scene.meshes){
    let root=mesh.parent
    while(root?.parent)root=root.parent
    const name=root?.name??mesh.name
    if(!groups.has(name))groups.set(name,[])
    groups.get(name)!.push(mesh)
  }
  return [...groups].map(([name,meshes])=>{
    const materials=[...new Set(meshes.map(m=>m.material?.name??'Default'))]
    const parts=[...new Set(meshes.map(m=>m.name))]
    const vertices=meshes.reduce((sum,m)=>sum+m.getTotalVertices(),0)
    const triangles=meshes.reduce((sum,m)=>sum+Math.floor(m.getTotalIndices()/3),0)
    const keywords=[name,...materials,...parts].join(' ').toLowerCase()
    return {name,meshes,materials,parts,vertices,triangles,keywords}
  }).sort((a,b)=>a.name.localeCompare(b.name))
}

export function assets(host:HTMLElement,scene:Scene):void{
  host.innerHTML=`
    <h3>Scene assets</h3>
    <div class="dev-row">
      <input type="search" aria-label="Filter scene assets" placeholder="Name, part or material" autocomplete="off">
      <button type="button">Refresh</button>
    </div>
    <div class="dev-row" style="margin:10px 0">
      <select aria-label="Asset group" size="6"></select>
    </div>
    <div class="dev-row">
      <h3>Geometry</h3>
      <button type="button" aria-pressed="false">Bounds off</button>
    </div>
    <div data-details style="white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.75;color:#b1d5df"></div>`
  const search=host.querySelector('input')!
  const list=host.querySelector('select')!
  const [refresh,bounds]=Array.from(host.querySelectorAll('button'))
  const details=host.querySelector<HTMLElement>('[data-details]')!
  const dialog=host.closest('dialog')
  let groups:ReturnType<typeof catalogue>=[]
  const highlighted=new Set<AbstractMesh>()
  function clear(){
    for(const mesh of highlighted)if(!mesh.isDisposed())mesh.showBoundingBox=false
    highlighted.clear()
    bounds.textContent='Bounds off'
    bounds.setAttribute('aria-pressed','false')
  }
  function inspect(show:boolean){
    clear()
    const group=groups.find(g=>g.name===list.value)
    bounds.disabled=!group
    if(!group){
      details.textContent='No matching assets.'
      return
    }
    const {name,meshes,vertices,triangles,materials,parts}=group
    details.textContent=[
      name+' · '+meshes.length+' meshes',
      vertices.toLocaleString('en-US')+' vertices · '+triangles.toLocaleString('en-US')+' triangles',
      'Parts · '+parts.join(', '),
      'Materials · '+materials.join(', '),
      'Counts include hidden meshes and instances.'
    ].join('\n')
    if(!show)return
    for(const mesh of meshes){
      if(mesh.isDisposed()||mesh.showBoundingBox)continue
      mesh.showBoundingBox=true
      highlighted.add(mesh)
    }
    bounds.textContent='Bounds on'
    bounds.setAttribute('aria-pressed','true')
  }
  function filter(){
    const query=search.value.trim().toLowerCase().replace(/^#/,'')
    const previous=list.value
    const matches=groups.filter(g=>g.keywords.includes(query))
    list.replaceChildren(...matches.map(g=>new Option(g.name+'  ·  '+g.meshes.length,g.name)))
    list.selectedIndex=matches.length?Math.max(0,matches.findIndex(g=>g.name===previous)):-1
    inspect(false)
  }
  function reload(){
    clear()
    if(host.hidden||(dialog&&!dialog.open))return
    groups=catalogue(scene)
    filter()
  }
  refresh.onclick=reload
  list.onchange=()=>inspect(true)
  search.oninput=filter
  bounds.onclick=()=>inspect(!highlighted.size)
  const observer=new MutationObserver(reload)
  observer.observe(host,{attributes:true,attributeFilter:['hidden']})
  if(dialog)observer.observe(dialog,{attributes:true,attributeFilter:['open']})
  scene.onDisposeObservable.addOnce(()=>{
    observer.disconnect()
    clear()
  })
  reload()
}
