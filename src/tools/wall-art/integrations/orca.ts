/** Windows OrcaSlicer 2.3.2-dev project. Plate coordinates are millimetres. */
import {zipSync,unzipSync} from 'fflate';
import {modelXML,packageHeaders} from '../../../shared/export/stream-three-mf.ts';
import type {Part} from '../../../shared/geometry/types.ts';
import {validateMesh} from '../../../shared/geometry/validate-mesh.ts';
import {pack,printer,type Printer,type Plate,type Item} from '../kit/packing.ts';
import {onBed} from '../kit/plate.ts';

export const target='orca-2.3.2-dev-a1-v1';
export type Project={printer:Printer;plates:Plate[];parts:Part[];items:Item[];mapping:string};
export function mapping(parts:Part[]){
  const slots=new Map<number,string>();
  for(const {material:m} of parts){
    if(!m||slots.has(m.slot)&&slots.get(m.slot)!==m.colour)return '';
    slots.set(m.slot,m.colour);
  }
  if(slots.size>2)return '';
  return [...slots].sort(([a],[b])=>a-b).map(([s,c],i)=>`Band ${s} ${c} → ${i+1}: Bambu PLA Basic`).join('; ');
}
export function writeOrca(input:Project){
  const {plates,parts}=input;
  if(printer(input.printer).profile!=='A1'||!input.mapping||input.mapping!==mapping(parts)||!plates.length||plates.length>2)
    throw Error('Use A1, one or two plates and confirmed PLA mappings.');
  // Replay the bounded fit from the accepted CAD envelopes before moving any mesh.
  if(JSON.stringify(pack(input.items,input.printer))!==JSON.stringify(plates))
    throw Error('Plate placement changed. Check fit again.');
  const ordered=new Map(parts.map(p=>[p.id,p]));
  const slots=[...new Set(parts.map(p=>p.material!.slot))].sort((a,b)=>a-b);
  const placed:Part[]=[];
  let objects='',beds='',cost=0;
  for(const [i,plate] of plates.entries()){
    if(!plate.items.length)throw Error('Empty plate.');
    beds+=`<plate><metadata key="plater_id" value="${i+1}"/><metadata key="plater_name" value="Plate ${i+1}"/><metadata key="locked" value="false"/>`;
    for(const item of plate.items){
      const original=ordered.get(item.id);
      if(!original||original.material?.slot!==plate.group)throw Error('Invalid plate assignment.');
      ordered.delete(item.id);
      cost+=original.mesh.positions.length*40+original.mesh.indices.length*24+2048;
      if(cost>24*1024**2)throw Error('Project exceeds writer memory. Use portable plates.');
      const p=onBed(original,item);
      validateMesh(p.mesh);
      if(!Number.isInteger(original.mapNumber)||original.mapNumber<1||p.bounds.max[2]+p.translation[2]>256||
        [0,1].some(j=>p.bounds.min[j]!+p.translation[j]!<0||p.bounds.max[j]!+p.translation[j]!>256))throw Error('Invalid A1 part or placement.');
      // Orca places the second bed one bed width plus 20% to the right.
      placed.push({...p,translation:[p.translation[0]+i*307.2,p.translation[1],p.translation[2]]});
      const n=placed.length;
      objects+=`<object id="${n}"><metadata key="name" value="Part-${original.mapNumber}"/><metadata key="extruder" value="${slots.indexOf(plate.group)+1}"/><part id="${n}" subtype="normal_part"><metadata key="name" value="Part-${original.mapNumber}"/></part></object>`;
      beds+=`<model_instance><metadata key="object_id" value="${n}"/><metadata key="instance_id" value="0"/><metadata key="identify_id" value="${n}"/></model_instance>`;
    }
    beds+='</plate>';
  }
  if(ordered.size||placed.length!==parts.length)throw Error('Missing project parts.');
  const xml=Array.from(modelXML(placed)).join('').replace('<resources>',
    '<metadata name="Application">OrcaSlicer-2.3.2-dev</metadata><metadata name="BambuStudio:3mfVersion">1</metadata><resources>');
  const settings={version:'2.3.2-dev',type:'project',printer_settings_id:'Bambu Lab A1 0.4 nozzle',printer_model:'Bambu Lab A1',printer_variant:'0.4',nozzle_diameter:['0.4'],
    printable_area:['0x0','256x0','256x256','0x256'],printable_height:'256',print_settings_id:'0.20mm Standard @BBL A1',
    filament_settings_id:slots.map(()=>'Bambu PLA Basic @BBL A1'),filament_type:slots.map(()=>'PLA'),
    filament_diameter:slots.map(()=>'1.75'),filament_vendor:slots.map(()=>'Bambu Lab'),filament_ids:slots.map(()=>'GFA00'),
    filament_colour:slots.map(s=>parts.find(p=>p.material!.slot===s)!.material!.colour)};
  const files={...packageHeaders,'3D/3dmodel.model':xml,'Metadata/project_settings.config':JSON.stringify(settings),
    'Metadata/model_settings.config':`<?xml version="1.0"?><config>${objects}${beds}</config>`};
  const entries=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,new TextEncoder().encode(v)]));
  const bytes=zipSync(entries),actual=unzipSync(bytes);
  for(const [name,data] of Object.entries(entries))if(actual[name]?.length!==data.length||data.some((v,i)=>v!==actual[name]![i]))throw Error('Project verification failed.');
  return bytes;
}
