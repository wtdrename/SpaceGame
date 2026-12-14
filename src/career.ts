import {World} from './world/world.ts'

export type Paint={span:number,colors:string[]}
export type Slot='auto'|'backup'|'1'|'2'|'3'
const key=(slot:Slot)=>'driftline.career.'+slot
export const factory:Paint={span:100,colors:['#b9d1da','#ff5620','#45ffff']}

function decode(raw:string){
  const {version,savedAt,world,paint}=JSON.parse(raw)
  if(version!==1||!Number.isSafeInteger(savedAt)||savedAt<=0||savedAt>8.64e15||
    !Number.isInteger(paint.span)||paint.span<80||paint.span>125||
    !Array.isArray(paint.colors)||paint.colors.length!==3||
    !paint.colors.every((c:unknown)=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c)))
    throw Error('Invalid career')
  return {savedAt:savedAt as number,world:World.from(world),paint:paint as Paint}
}

// Slots are independent. Never rotate damaged data over the previous good save.
export class Careers {
  private storage:Pick<Storage,'getItem'|'setItem'|'removeItem'>
  constructor(storage:Pick<Storage,'getItem'|'setItem'|'removeItem'>){this.storage=storage}

  read(slot:Slot){
    const raw=this.storage.getItem(key(slot))
    return raw===null?null:decode(raw)
  }

  save(slot:Exclude<Slot,'backup'>,world:World,paint:Paint){
    const raw=JSON.stringify({version:1,savedAt:Date.now(),world:world.snapshot(),paint})
    decode(raw)
    if(slot==='auto'){
      const previous=this.storage.getItem(key(slot))
      if(previous){
        let valid=true
        try{decode(previous)}catch{valid=false}
        if(valid)this.storage.setItem(key('backup'),previous)
      }
    }
    this.storage.setItem(key(slot),raw)
  }

  discard(slot:Slot){this.storage.removeItem(key(slot))}
}
