import {Engine} from '@babylonjs/core/Engines/engine'
import {Scene} from '@babylonjs/core/scene'
import {HemisphericLight} from '@babylonjs/core/Lights/hemisphericLight'
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight'
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector'
import '@babylonjs/core/Meshes/instancedMesh'
import {createLandmarks} from './landmarks.ts'
import {createBridge} from './bridge.ts'
import {createGateTransit} from './gateTransit.ts'
import {sky} from './sky'
import {models} from './models'
import {createCamera} from './camera.ts'
import {World} from './world/world.ts'
import {createWorldRenderer} from './world/render.ts'
import {createTools} from './dev/tools.ts'
import {bindInput} from './input.ts'
import {createHud} from './hud.ts'

const view=document.querySelector<HTMLCanvasElement>('#view')!
const engine=new Engine(view,true)
const scene=new Scene(engine)
const fill=new HemisphericLight('ambient',V.Up(),scene)
fill.diffuse.set(.65,.8,1)
fill.groundColor.set(.22,.31,.52)
const sun=new DirectionalLight('sun',new V(-.68,-.76,.36),scene)
sun.diffuse.set(1,.86,.72)
const world=new World()
sky(scene,world)
const station=world.entities[0]
const {player}=world
const {nav}=player
const {ship,jets}=models(scene,station.position)
const camera=createCamera(scene,view,ship,jets)
const syncWorld=createWorldRenderer(scene,world)
const syncLandmarks=createLandmarks(scene,world)
const {updateHud,selectAt}=createHud(scene,world,nav,order=>nav.command(order,player.position))
let paused=false

function reset(){
  world.resetFlight()
  camera.reset()
}

const tools=createTools({scene,world,ship,entities:()=>[player,...world.entities],reset,pause:value=>paused=value,
  select:id=>{
    const target=world.entities.find(e=>e.id===id)
    if(target)world.select(target)
  }
})
const controls=bindInput(view,{flight:()=>player.flight,nav,blocked:()=>tools.open||bridge.open,
  station:()=>world.entities[0],warping:()=>world.warp.active,
  tools:tools.toggle,reset,selectAt,resize:()=>engine.resize()})

const transit=createGateTransit(scene,ship,camera.camera)
const bridge=createBridge(world,tools,()=>controls.clear(),()=>camera.reset(player.flight.orientation),transit)

engine.runRenderLoop(()=>{
  const dt=Math.min(.1,engine.getDeltaTime()/1000)
  if(tools.open||bridge.open)controls.clear()
  const contact=!paused&&!bridge.open?world.update(dt,controls.keys):undefined
  bridge.update(paused?0:dt,contact)
  syncWorld()
  syncLandmarks(dt,transit.pulse)
  if(!bridge.travelling)camera.update(player.flight,dt,nav.tactical)
  scene.render()
  updateHud(player.flight)
  tools.update()
})
