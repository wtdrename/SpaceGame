import type {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {Color3} from '@babylonjs/core/Maths/math.color'

// Material IDs match the shared palette in models.ts.
const channels=['b9d1da','ff5620','45ffff']
const presets=[
  {name:'Swift',colors:['#b9d1da','#ff5620','#45ffff'],span:100},
  {name:'Solar courier',colors:['#ffaf31','#282945','#ffa343'],span:84},
  {name:'Polar survey',colors:['#effaff','#0074ac','#57ff91'],span:120},
  {name:'Night run',colors:['#313050','#ee4978','#d568ff'],span:94},
]

export function designer(host:HTMLElement,ship:TransformNode){
  const meshes=ship.getChildMeshes(true)
  const wings=meshes.filter(mesh=>mesh.name==='wing')
  const tips=meshes.filter(mesh=>mesh.name==='panel'&&Math.abs(mesh.position.x)>2)
  const materials=new Map<string,StandardMaterial>()
  for(const mesh of meshes){
    const source=mesh.material
    if(!(source instanceof StandardMaterial))continue
    const id=source.name.replace(/^swift-/,'')
    if(!channels.includes(id))continue
    const local=materials.get(id)??(source.name===id?source.clone('swift-'+id):source)
    materials.set(id,local)
    mesh.material=local
  }

  host.innerHTML=`
    <h3>Swift / Ship designer</h3>
    <div class="dev-row">
      <select aria-label="Ship preset">
        ${presets.map((p,i)=>`<option value="${i}">${p.name}</option>`).join('')}
        <option value="custom" disabled>Custom</option>
      </select>
      <button type="button">Reset ship</button>
    </div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:14px 0">
      ${['Hull','Stripe','Lights'].map(name=>`
        <div>${name}<input aria-label="${name}" type="color" style="display:block;width:100%;height:34px;padding:2px;cursor:pointer"></div>
      `).join('')}
    </div>
    <div class="dev-row">Wingspan <input aria-label="Wingspan" type="range" min="80" max="125" style="accent-color:#77f3e2"><output></output></div>
    <p style="color:#92adbb">Live preview · Saved with career · Cosmetic changes</p>`
  const picker=host.querySelector('select')!
  const colors=Array.from(host.querySelectorAll<HTMLInputElement>('input[type=color]'))
  const span=host.querySelector<HTMLInputElement>('input[type=range]')!
  const readout=host.querySelector('output')!

  function apply(){
    colors.forEach((input,i)=>{
      const m=materials.get(channels[i])
      if(!m)return
      m.diffuseColor=Color3.FromHexString(input.value)
      if(i===2)m.emissiveColor=m.diffuseColor
    })
    const factor=span.valueAsNumber/100
    for(const wing of wings)wing.scaling.x=factor
    for(const tip of tips)tip.position.x=Math.sign(tip.position.x)*3.62*factor
    readout.value=span.value+'%'
    const index=presets.findIndex(p=>p.span===span.valueAsNumber&&colors.every((c,i)=>c.value===p.colors[i]))
    picker.value=index<0?'custom':String(index)
  }
  function preset(index:number){
    const p=presets[index]
    span.valueAsNumber=p.span
    colors.forEach((input,i)=>input.value=p.colors[i])
    apply()
  }
  picker.onchange=()=>preset(Number(picker.value))
  host.querySelector('button')!.onclick=()=>preset(0)
  span.valueAsNumber=Math.round((wings[0]?.scaling.x??1)*100)
  span.oninput=apply
  colors.forEach((input,i)=>{
    input.value=materials.get(channels[i])?.diffuseColor.toHexString()??presets[0].colors[i]
    input.oninput=apply
  })
  apply()
  return {
    snapshot:()=>({span:span.valueAsNumber,colors:colors.map(input=>input.value)}),
    restore(data:{span:number,colors:string[]}){
      span.valueAsNumber=data.span
      colors.forEach((input,i)=>input.value=data.colors[i])
      apply()
    }
  }
}
