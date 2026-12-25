/** Simultaneous printing, 0.4 mm nozzle. Source and independent limits: docs/qa/wall-art-integrations.md. */
import {defaultBed,type Bed} from '../model/frame-bed.ts';

const corner:Bed={...defaultBed,buildHeight:250,keepouts:[[[0,0],[18,0],[18,28],[0,28]]]};
export const machines={
  'A1 mini':{...defaultBed,bedWidth:180,bedDepth:180,buildHeight:180},
  A1:defaultBed,P1P:corner,P1S:corner,X1:corner,'X1 Carbon':corner,X1E:corner,
  H2S:{...defaultBed,bedWidth:340,bedDepth:320,buildHeight:340},
  H2D:{...defaultBed,bedWidth:350,bedDepth:320,buildHeight:325,perEdgeMargins:true,left:30,right:30},
} satisfies Record<string,Bed>;
export function named(id:string):id is keyof typeof machines{return Object.hasOwn(machines,id);}
