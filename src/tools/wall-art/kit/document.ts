/** Vector pages. Paper geometry is in mm until the final PDF operation. */
import {PDFDocument,clip,endPath,popGraphicsState,pushGraphicsState,rectangle,rgb} from 'pdf-lib';
import {assumptions,weight,type Rows} from './assembly.ts';
export type Paper={paper:'A4'|'Letter';landscape:boolean;margin:number;overlap:number};
export const defaultPaper:Paper={paper:'A4',landscape:false,margin:10,overlap:10};
export type Pages='sheet'|'map'|'both';
const pt=72/25.4;

export function pagePlan(rows:Rows,{paper,landscape,margin,overlap}:Paper,mode:Pages){
  if(!rows.length||!['A4','Letter'].includes(paper)||!Number.isInteger(margin)||margin<5||margin>25||!Number.isInteger(overlap)||overlap<5||overlap>20)throw Error('Check paper settings.');
  const [w,h]=paper==='A4'?[210,297]:[215.9,279.4];
  const width=landscape?h:w,height=landscape?w:h,dx=width-2*margin,dy=height-2*margin-24;
  const left=Math.min(...rows.map(r=>r.bounds.min[0])),bottom=Math.min(...rows.map(r=>r.bounds.min[1]));
  const extent=(axis:0|1)=>Math.max(...rows.map(r=>r.bounds.max[axis]));
  const tiles=(size:number,span:number)=>Math.max(1,Math.ceil((size-overlap)/(span-overlap)));
  const nx=tiles(extent(0)-left,dx),ny=tiles(extent(1)-bottom,dy),lines=Math.floor(dy/6);
  const sheets=mode==='map'?0:1+Math.ceil(rows.length/lines),maps=mode==='sheet'?0:nx*ny;
  if(!Number.isSafeInteger(maps)||maps+sheets>256)throw Error(mode==='sheet'?'Print sheet exceeds 256 pages.':'Map exceeds 256 pages. Use Download print sheet PDF.');
  return {width,height,dx,dy,left,bottom,nx,ny,lines,sheets,maps};
}

export async function documentPDF(rows:Rows,paper:Paper,mode:Pages,density:number,warnings:string[],locale='en'){
  const it=locale==='it';
  const {margin:m,overlap}=paper;
  const {width,height,dx,dy,left,bottom,nx,ny,lines,sheets,maps}=pagePlan(rows,paper,mode);
  const pdf=await PDFDocument.create();
  for(let n=0;n<sheets+maps;n++){
    const page=pdf.addPage([width*pt,height*pt]);
    const text=(s:string,x:number,y:number,size=9)=>page.drawText(s.replace(/[^\x20-\x7e]/g,'?'),{x:x*pt,y:y*pt,size});
    const line=(x:number,y:number,a:number,b:number)=>page.drawLine({start:{x:x*pt,y:y*pt},end:{x:a*pt,y:b*pt},thickness:.5});
    const top=height-m-5;
    if(n<sheets){
      if(!n){
        text(it?'Schema di montaggio':'Assembly overview',m,top,14);
        const info=[it?`${rows.length} ${rows.length===1?'pezzo decorativo':'pezzi decorativi'} / ${weight(rows,density).toFixed(1).replace('.',',')} g a ${String(density).replace('.',',')} g/cm3`:`${rows.length} decorative parts / ${weight(rows,density).toFixed(1)} g at ${density} g/cm3`,
          it?'Solo volume pieno. Riempimento effettivo, supporti e scarti esclusi.':assumptions,
          it?`Vista frontale. +Y in alto. Allinea le croci e sovrapponi i fogli di ${overlap} mm.`:`Front view. +Y up. Match crosses and overlap sheets by ${overlap} mm.`,
          it?'Coordinate sul piano. Verifica forma e centro dei pezzi senza numero.':'Plate positions are bed coordinates. Match unmarked parts by shape and centre.',
          ...Array.from(new Set(rows.map(r=>r.group)),group=>{
            const parts=rows.filter(p=>p.group===group);
            return `${it?'Colore':'Slot'} ${group}: ${parts[0]!.material?.label??(it?'Predefinito':'Default')} / ${parts.length} ${it?(parts.length===1?'pezzo':'pezzi'):'parts'}`;
          }),...warnings];
        let y=top-10;
        for(const s of info)for(const chunk of s.match(/.{1,76}/g)??[]){
          if(y<m)throw Error('Too many warnings for the overview.');
          text(chunk,m,y);y-=6;
        }
      }else{
        text(it?`Piatti ${n}/${sheets-1} / piano XY, rotazione, centro di montaggio XY (mm)`:`Plate checklist ${n}/${sheets-1}   /   bed XY, rotation, assembly centre XY (mm)`,m,top);
        rows.slice((n-1)*lines,n*lines).forEach((r,i)=>{
          const {x,y,angle}=r.print;
          const pair=(values:readonly number[])=>values.map(v=>it?v.toFixed(1).replace('.',','):v.toFixed(1)).join(it?'; ':', ');
          text(`[ ] P${r.plate}   #${r.number}   ${it?'colore':'slot'} ${r.group}   ${pair([x,y])}   ${angle} ${it?'gradi':'deg'}   ${pair(r.center)}   ${it?(r.mark==='map-only'?'solo mappa':'inciso'):r.mark}`,m,top-8-i*6,8);
        });
      }
      continue;
    }
    const col=(n-sheets)%nx,row=Math.floor((n-sheets)/nx),x=left+col*(dx-overlap),y=bottom+row*(dy-overlap),base=m+14;
    text(it?`Riga ${row+1}/${ny}   Colonna ${col+1}/${nx}   +Y in alto   Stampa al 100% senza adattamento`:`Row ${row+1}/${ny}   Column ${col+1}/${nx}   +Y up   Print at 100%; disable fit to page`,m,top);
    line(m,m+4,m+100,m+4);line(m,m+2,m,m+6);line(m+100,m+2,m+100,m+6);text('100 mm',m+103,m+3);
    line(m+dx-2,m+1,m+dx-2,m+9);line(m+dx-2,m+9,m+dx-4,m+6);line(m+dx-2,m+9,m+dx,m+6);
    page.pushOperators(pushGraphicsState(),rectangle(m*pt,base*pt,dx*pt,dy*pt),clip(),endPath());
    for(const r of rows){
      const {min,max}=r.bounds;
      if(max[0]<x||max[1]<y||min[0]>x+dx||min[1]>y+dy)continue;
      for(const path of r.paths)page.drawSvgPath(path,{x:(m-x)*pt,y:(base-y)*pt,scale:pt,borderWidth:.15,borderColor:rgb(0,0,0)});
      const [cx,cy]=r.center;
      text(String(r.number),m+cx-x-String(r.number).length*.8,base+cy-y-1,8);
    }
    for(const a of [m+overlap/2,m+dx-overlap/2])for(const b of [base+overlap/2,base+dy-overlap/2]){
      line(a-2,b,a+2,b);line(a,b-2,a,b+2);
    }
    page.pushOperators(popGraphicsState());
  }
  return pdf.save();
}
