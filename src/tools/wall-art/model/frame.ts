/** Generator 5 evaluation profiles. Dimensions in mm, included angle in degrees. */
import {DesignError} from './budget.ts';
import {exactObject} from './validation.ts';
import {dimension} from './frame-bed.ts';
import type {ParametersV4} from './parameters-v4.ts';

export const hardwareRules={shankDiameter:[2,6,.1],throughDiameter:[2.2,7,.1],headDiameter:[4,12,.1],
  countersinkAngle:[60,120,1],headDepth:[.5,5,.1],remainingSeatMaterial:[1.2,4,.1],holeEdgeLigament:[1.2,5,.1],requestedHoleCount:[2,16,1]} as const;
export type Hardware=Record<keyof typeof hardwareRules,number>&{headSeat:'countersink'|'counterbore'};
export const frameRules={pocketClearance:[.1,.6,.05],ribHeight:[1,8,.5],plateThickness:[1.2,5,.2],
  extraBorderWidth:[0,30,.5],extraBorderHeight:[0,30,.5],cornerRadius:[0,30,.5]} as const;
export const defaultFrame={frameEnabled:false,pocketClearance:.25,ribHeight:3,plateThickness:3.8,extraBorderWidth:0,
  extraBorderHeight:0,cornerRadius:0,lightweightPockets:true,screwHoles:true,hardwareProfileId:null as null|'custom-v1',
  hardware:null as null|Hardware,retentionProfileId:null as null|'bonded-carrier-evaluation-v1'};
export type Frame=typeof defaultFrame;

export function seatDepth(h:Hardware){
  return h.headSeat==='counterbore'?h.headDepth:(h.headDiameter-h.throughDiameter)/(2*Math.tan(h.countersinkAngle*Math.PI/360));
}
export function bossHeight(h:Hardware,plate:number){
  return Math.max(0,Math.max(seatDepth(h),h.headDepth)+h.remainingSeatMaterial-plate);
}
export function validateFrame(value:unknown,p:ParametersV4):Frame{
  const f=exactObject(value,Object.keys(defaultFrame)) as Frame;
  for(const [key,[min,max,step]] of Object.entries(frameRules))dimension(f[key as keyof Frame],min,max,step,key);
  if(![f.frameEnabled,f.lightweightPockets,f.screwHoles].every(v=>typeof v==='boolean')||
    (f.retentionProfileId!==null&&f.retentionProfileId!=='bonded-carrier-evaluation-v1'))throw new DesignError('FRAME','Invalid frame switches or retention profile.');
  if(f.hardwareProfileId!==null||f.hardware!==null){
    if(f.hardwareProfileId!=='custom-v1')throw new DesignError('FRAME','Choose a supported hardware profile.');
    const h=exactObject(f.hardware,[...Object.keys(hardwareRules),'headSeat']) as Hardware;
    for(const [key,[min,max,step]] of Object.entries(hardwareRules))dimension(h[key as keyof Hardware],min,max,step,key);
    if(!['counterbore','countersink'].includes(h.headSeat)||h.throughDiameter<=h.shankDiameter||h.headDiameter<=h.throughDiameter)
      throw new DesignError('FRAME','Check the head seat and increase diameters from shank to hole to head.');
    if(Math.abs(seatDepth(h)-h.headDepth)>.1+1e-10)throw new DesignError('FRAME','Countersink depth does not match the cone.');
  }
  if(f.frameEnabled){
    if(f.screwHoles&&!f.hardware)throw new DesignError('FRAME','Frame setup incomplete. Enter measured hardware or disable screw holes.');
    if(!p.plinthEnabled||p.baseThickness<f.ribHeight+1.2)throw new DesignError('FRAME','Enable a plinth at least 1.2 mm taller than the rib.');
    if(p.gap<1.2+2*f.pocketClearance-1e-10)throw new DesignError('FRAME','Increase the gap to preserve 1.2 mm ribs.');
  }
  return structuredClone(f);
}
