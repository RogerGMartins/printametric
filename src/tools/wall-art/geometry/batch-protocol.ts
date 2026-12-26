/** Bounded, private native jobs. The controller retains accepted archives; workers
 * own fresh heaps and transfer only newly created outputs. Units are millimeters. */
import type { Bounds, ModelResult, Part } from '../../../shared/geometry/types.ts';
import type { NativeSnapshot } from '../../../shared/geometry/native-snapshot.ts';
import type { ParametersV2 } from '../model/parameters-v2.ts';
import type { ParametersV3 } from '../model/parameters-v3.ts';
import type { ParametersV4 } from '../model/parameters-v4.ts';
import type { buildPartV3 } from './generate-v3.ts';
import type { BaseContour, ExcludedContour } from './layout-metadata.ts';
import type { Cell, XY } from './layouts/cells.ts';
import type { Identification } from './engraving.ts';
import type {FrameDesign} from '../model/definition.ts';
import type {tileFrame} from './frame-tiles.ts';

export type CustomOutline={asset:import('../assets/outline.ts').OutlineAsset;fit:'contain'|'stretch'};
export type FrameJob=Pick<FrameDesign,'frame'|'bed'> & {bases:BaseContour[];parts:ArchivedPart[];custom?:CustomOutline};
export type FrameResult={tiles:Omit<ReturnType<typeof tileFrame>['tiles'][number],'solid'>[];
  centers:number[][];exceptions:string[];boss:number;parts:ArchivedPart[];coupon:ArchivedPart[]};

export interface ArchivedPart {
  printAngle?:number;
  movement?: NonNullable<ReturnType<typeof buildPartV3>['movement']>;
  part: Part; snapshot: NativeSnapshot; identification: Identification;
  assemblyBounds: Bounds; clearanceHull: XY[] | null;
}
export type BatchRequest = { parameters: ParametersV2 | ParametersV3 | ParametersV4; generatorVersion?: 2 | 3 | 4;
  operationLimit?: number; evaluationLimit?: number; module: WebAssembly.Module; reservation: number } & (
  { stage:'frame';items:[FrameJob] } | { stage: 'partition'; items: Cell[];custom?:CustomOutline } | { stage: 'parts'; items: BaseContour[];blocks?:import('../model/blocks.ts').Blocks;
    image?:{asset:import('../assets/image.ts').ImageAsset;settings:import('../assets/settings.ts').AssetFields['image']} } |
  { stage: 'clearance'; items: [ArchivedPart, ArchivedPart][] } | { stage: 'step'; items: ArchivedPart[] });
export interface BatchResult {
  frame?:FrameResult;
  bases: BaseContour[]; excluded: ExcludedContour[]; parts: ArchivedPart[];
  operations: number; triangles: number; retainedBytes: number; wasmBytes: number;
  evaluations?: number;
  step?: Uint8Array<ArrayBuffer>;
}
export interface LayoutSnapshot {
  frame?:FrameResult;
  parameters: ParametersV2 | ParametersV3 | ParametersV4; generatorVersion?: 2 | 3 | 4; result: ModelResult; parts: ArchivedPart[];
  bases: BaseContour[]; excluded: ExcludedContour[]; exclusionKey: string;
  partitionBytes: number; retainedBytes: number;
}
export interface BatchPort {
  onmessage: ((event: MessageEvent<{ result?: BatchResult; error?: { code: string; message: string; field?: string } }>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  postMessage(request: BatchRequest): void;
  terminate(): void;
}
