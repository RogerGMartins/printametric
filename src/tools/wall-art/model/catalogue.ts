/** Catalogue 1. Recipes refer only to the frozen generator-4 defaults. */
import {defaultPalette,type Palette} from './colour.ts';
import {DEFAULT_PARAMETERS_V4 as base,newInfluence,resizeMovement,validateParametersV4,type Influence,type ParametersV4} from './parameters-v4.ts';
import type {ColourDesign} from './definition.ts';

export const shortcuts=['M1','M3','S1','S4','F1','F5'];
export const triples=[defaultPalette().colours.slice(0,3),['#24364B','#C56642','#EDE3CB'],['#163D48','#43968E','#F3CA75']];
export function recolour(p:Palette,index:number) {
  const triple=triples[index]!;
  return {...p,colours:p.colours.map((v,i)=>i<p.bandCount?triple[i%3]!:v)};
}
function recipe(id:string,title:string,overrides:Partial<ParametersV4>,points:Partial<Influence>[]=[],palette:Partial<Palette>={}) {
  const family='MSF'.indexOf(id[0]!);
  const defaults=family===2?{depth:4,stepBlend:0,topRatio:.65,density:1,concavity:1}:{depth:10};
  const parameters=validateParametersV4({...base,...defaults,...overrides,points:points.map((q,i)=>({
    ...newInfluence(base,`point-${i+1}`),radius:130,fade:150,strength:2,...q}))});
  const definition:ColourDesign={modelSchemaVersion:5,generatorVersion:4,parameters,palette:{...recolour(defaultPalette(),family),...palette}};
  return {id,title,definition};
}
const magnet={type:'magnet'} as const;
export const catalogue=[
  recipe('M1','Turning field',{},[{opening:.25}]),
  recipe('M2','Swept arms',{},[{x:-100,opening:.5},{x:100,opening:-.5}]),
  recipe('M3','Gathering field',{topRatio:.1},[magnet]),
  recipe('M4','Opening field',{},[{...magnet,strength:-2}]),
  recipe('M5','Paired currents',{},[{...magnet,x:-100},{...magnet,x:100,strength:-2}]),
  recipe('M6','Quiet center',{calmRing:true},[{}]),
  recipe('M7','Ray field',{layout:'radial',pitch:100,topRatio:.65,concavity:1},[{...magnet,strength:-3,radius:350}]),
  recipe('M8','Inward fins',{topRatio:.65,concavity:1},[{...magnet,strength:1,lean:.1}]),
  recipe('S1','Inclined blocks',{topRatio:1,concavity:1,depth:0},[{type:'flow',strength:1}]),
  recipe('S2','Layered blades',{topRatio:.2,concavity:1,depth:0},[{type:'flow',strength:3,direction:45}]),
  recipe('S3','Small summits',{topRatio:.10,concavity:1}),
  recipe('S4','Broad summits',{topRatio:.72,concavity:1}),
  recipe('S5','Terrace wave',{depth:30}),
  recipe('S6','Blended spires',{depth:2,topRatio:.15,stepBlend:.5,concavity:1}),
  recipe('S7','Curved flanks',{topRatio:.45,concavity:3}),
  recipe('F1','Uneven dunes',{family:'dunes',surfaceSeed:27}),
  recipe('F2','Continuous tide',{depth:2}),
  recipe('F3','Annular rise',{family:'ring'}),
  recipe('F4','Broken ridges',{family:'ridges',surfaceSeed:31,density:3,stepBlend:1}),
  recipe('F5','Scattered tones',{stepBlend:1},[],{assignment:'random',colourSeed:73}),
  recipe('F6','Winding relief',{family:'spiral',spiralArms:3,stepBlend:1}),
  recipe('F7','Soft hills',{family:'random',surfaceSeed:43}),
  recipe('F8','Directional tones',{family:'dome'},[],{assignment:'gradient',gradientAngle:45}),
];
export function adaptPreset(d:ColourDesign,size:Pick<ParametersV4,'width'|'height'>):ColourDesign {
  return {...d,parameters:resizeMovement(d.parameters,size)};
}
