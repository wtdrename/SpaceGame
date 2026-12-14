import {Scene} from '@babylonjs/core/scene'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder'
import {CreateCylinder} from '@babylonjs/core/Meshes/Builders/cylinderBuilder'
import {CreateTorus} from '@babylonjs/core/Meshes/Builders/torusBuilder'
import {CreateIcoSphere} from '@babylonjs/core/Meshes/Builders/icoSphereBuilder'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {Color3} from '@babylonjs/core/Maths/math.color'
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector'

export function models(scene:Scene,port:V){
  const ship=new TransformNode('Swift',scene)
  const hub=new TransformNode('Kestrel',scene)
  hub.position.copyFrom(port)
  const paint=(hex:string,lit=false)=>{
    const m=new StandardMaterial(hex,scene)
    m.diffuseColor=Color3.FromHexString('#'+hex)
    m.specularColor.set(.06,.08,.12)
    if(lit) m.emissiveColor=m.diffuseColor
    return m
  }
  const white=paint('b9d1da'),dark=paint('172038'),metal=paint('425879'),gold=paint('ff5620')
  const ice=paint('45ffff',true),amber=paint('ff9028',true),glass=paint('07607b')
  function part(parent:TransformNode,m:StandardMaterial,x:number,y:number,z:number,w:number,h:number,l:number){
    const b=CreateBox('panel',{width:w,height:h,depth:l},scene)
    b.parent=parent;b.position.set(x,y,z);b.material=m
    return b
  }
  function cone(parent:TransformNode,m:StandardMaterial,x:number,y:number,z:number,a:number,b:number,l:number){
    const c=CreateCylinder('hull',{diameterTop:a,diameterBottom:b,height:l,tessellation:8},scene)
    c.parent=parent;c.position.set(x,y,z);c.rotation.x=Math.PI/2;c.material=m
    return c.convertToFlatShadedMesh()
  }
  // Adjacent tapered panels share the same swept leading and trailing edges.
  function wing(side:number,from:number,to:number,m:StandardMaterial){
    const panel=CreateBox('wing',{size:1,updatable:true},scene)
    const vertices=panel.getVerticesData('position')!
    for(let i=0;i<vertices.length;i+=3){
      const t=vertices[i]*side>0?to:from
      vertices[i]=side*(.42+3.26*t)
      vertices[i+1]=.08+.22*t+vertices[i+1]*(.42-.31*t)
      vertices[i+2]=.34-1.94*t+vertices[i+2]*(3.62-2.88*t)
    }
    panel.updateVerticesData('position',vertices,true)
    panel.parent=ship
    panel.material=m
    panel.convertToFlatShadedMesh()
  }
  cone(ship,white,0,0,.7,.35,1.52,5).scaling.z=.67
  cone(ship,dark,0,.35,.72,.15,.91,2.4)
  cone(ship,glass,0,.46,.74,.15,.75,2.1)
  part(ship,metal,0,.09,-1.34,1.3,.59,1.34)
  const jets=[]
  const plasma=paint('38dbff',true)
  plasma.alpha=.64
  for(const s of [-1,1]){
    wing(s,0,.61,white)
    wing(s,.61,.74,gold)
    wing(s,.74,.91,white)
    wing(s,.91,1,dark)
    part(ship,metal,s*3.62,.31,-1.39,.14,.19,1.44)
    part(ship,ice,s*3.62,.31,-2.14,.11,.08,.08)
    cone(ship,dark,s*1.14,0,-.55,.61,1.06,3.54)
    cone(ship,white,s*1.14,0,-.12,.50,1.12,2.68)
    cone(ship,gold,s*1.14,0,-1.54,1.1,1.1,.22)
    cone(ship,metal,s*1.14,0,-2.16,1.07,.91,.52)
    cone(ship,dark,s*1.14,0,-2.44,.83,.83,.06)
    cone(ship,ice,s*1.14,0,-2.49,.68,.62,.09)
    cone(ship,glass,s*1.14,0,-2.55,.47,.47,.04)
    cone(ship,ice,s*1.14,0,-2.59,.34,.29,.05)
    jets.push(cone(ship,plasma,s*1.14,0,-3,.56,.035,1))
    const fin=part(ship,white,s*1.42,.77,-1.07,.12,1.24,.82)
    fin.rotation.z=-s*.54;fin.rotation.x=-.44
    const tip=part(ship,gold,s*1.75,1.26,-1.35,.13,.16,.83)
    tip.rotation.copyFrom(fin.rotation)
    for(let i=0;i<5;i++)part(ship,dark,s*1.14,.49,-1.27+i*.14,.5,.08,.066)
  }
  part(ship,ice,0,.1,-2.02,.68,.07,.07)
  for(const [diameter,thickness,z,m] of [[76,6,0,white],[76,6,15,dark],[76,1,-3,amber],[64,2,2,metal],[22,4,0,metal],[18,1,-2,ice]] as const){
    const ring=CreateTorus('habitat',{diameter,thickness,tessellation:24},scene).convertToFlatShadedMesh()
    ring.parent=hub;ring.rotation.x=Math.PI/2;ring.position.z=z;ring.material=m
  }
  for(let i=0;i<24;i++){
    const t=i*Math.PI/12
    const spoke=new TransformNode('sector',scene)
    spoke.parent=hub;spoke.rotation.z=t
    part(spoke,i%4?white:gold,0,38,6,8,7,20)
    part(spoke,dark,0,38,-4.1,7,3,.4)
    part(spoke,ice,0,38,-4.4,5,.62,.4)
    if(i%4===0){
      part(spoke,dark,0,23,5,4,29,6)
      part(spoke,white,0,24,1,1.3,25,1)
      part(spoke,gold,0,42,5,6,3,14)
    }
  }
  const stone=paint('645875')
  let seed=5
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const rock=CreateIcoSphere('basalt',{subdivisions:2,flat:true},scene)
  rock.material=stone;rock.isVisible=false
  for(let i=0;i<260;i++){
    const a=rock.createInstance('rock'),x=rand()*920-460
    a.position.set(x,x*.18-60+rand()*65,70+rand()*550)
    a.rotation.set(rand()*6,rand()*6,rand()*6)
    a.scaling.set(1+rand()*6,1+rand()*4,1+rand()*4)
  }
  return {ship,jets}
}
