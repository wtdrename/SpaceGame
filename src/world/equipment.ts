// Hull characteristics are independent of meshes and paint presets.
export const swift={id:'swift',capacity:4,sensorRange:300,tank:100}

export const modules={
  standard:{name:'Standard',description:'Factory configuration',extraCargo:0,acceleration:1,sensors:1},
  cargo:{name:'Cargo pod',description:'+2 cargo slots',extraCargo:2,acceleration:1,sensors:1},
  drive:{name:'Drive booster',description:'+20% acceleration',extraCargo:0,acceleration:1.2,sensors:1},
  scanner:{name:'Survey array',description:'+50% sensor range',extraCargo:0,acceleration:1,sensors:1.5}
} as const
export type ModuleId=keyof typeof modules
export function isModule(id:unknown):id is ModuleId{
  return typeof id==='string'&&Object.hasOwn(modules,id)
}
