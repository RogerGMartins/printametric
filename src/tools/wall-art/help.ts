/** Each pair is a disclosure title and its explanation, in reading order. */
import {DEFAULT_PARAMETERS_V3,NUMERIC_NAMES_V3,NUMERIC_RULES_V3} from './model/parameters-v3.ts';

export const topics=[
  ['Size','The nominal rectangle sets scale. Gaps and clipped edges change the actual bounds. Reset size affects both dimensions.'],
  ['Outline import','Start with a built-in outline. Choose a closed SVG up to 2 MiB. Contain keeps the whole shape; Cover can crop it. Remove the import to use the built-in outline again.'],
  ['Layout','Pitch sets cell spacing. A larger gap leaves more space between bases. The layout seed affects irregular cells only. Reset restores layout values, not the surface seed.'],
  ['Numbering','The plan identifies every part. If an underside mark cannot fit, use its map number. Changing engraving depth has no effect on map-only parts.'],
  ['Shape','Top size is a percentage of the base. At 100% the sides do not taper. A plinth adds a straight section below the relief. Reset shape leaves colour choices intact.'],
  ['Surface','Amplitude changes height, not spacing. At zero amplitude the pattern has no height effect. At 100% blend, planar slope has no effect. Reset surface restores Wave.'],
  ['Image field','Choose a local PNG or JPEG up to 8 MiB. Relief controls height; colours select the nearest palette bands. With both off, the image has no effect. Remove it to clear the crop.'],
  ['Movement','Start with no points. Add up to eight. Lean is measured in degrees from vertical. Movement shifts the top, not the base. Remove the points to stop their influence.'],
  ['Plan','From the front, positive X goes right and positive Y goes up. Use the arrows to move a point. Escape cancels a drag. Selecting a part does not edit it.'],
  ['Colour and materials','Use one to eight bands. Solid weight assumes solid plastic. Check sliced weight for actual infill and supports. Custom colours do not specify a filament preset.'],
  ['Frame and hardware','The frame starts off. Pocket clearance applies on each side, so 0.2 mm adds 0.4 mm across. Screw dimensions only apply with holes enabled. Test the coupon first. No load rating.'],
  ['Printer and keepouts','Confirm usable dimensions in mm. Margins protect bed edges; spacing separates parts. Keepouts exclude areas inside the bed. Change printer clears the fit check.'],
  ['Print layout','Each plate has its own coordinates. Check fit again after a change. The layout does not move parts in the assembled model.'],
  ['Assembly and documents','Match numbers to the front view. Print full-scale sheets at 100% and measure the scale bar. Changing paper affects pages, not geometry.'],
  ['Projects, backup and sharing','Projects and recovery drafts stay in this browser. Save a backup before clearing site data. A link can reveal the design. Return to open panel keeps your edits.'],
  ['Preview and room','Zoom, light and room placement affect the view only. Edit panel leaves the room. Reset the view to frame the model again.'],
  ['Export and handoff','Export uses the accepted model. For packed parts use a kit. Save the OrcaSlicer project and open the downloaded 3MF as a project in OrcaSlicer. Check printer, plates and filament before slicing.'],
] as const;

export const italianTopics={
  Size:['Dimensioni','Il rettangolo nominale determina la scala. Gli spazi e i bordi tagliati cambiano le dimensioni effettive. Il ripristino agisce su entrambe le misure.'],
  'Outline import':['Importazione del contorno','Scegli un SVG chiuso fino a 2 MiB. Contieni mantiene tutta la forma; Copri può tagliarla. Rimuovi il file per tornare al contorno di base.'],
  Layout:['Disposizione','Il passo determina la distanza fra le celle. Lo spazio separa le basi. Il seme modifica solo le celle irregolari. Il ripristino non cambia il seme della superficie.'],
  Numbering:['Numerazione','La pianta identifica ogni pezzo. Se il numero non entra sulla base, usa la mappa. In questo caso la profondità di incisione non ha effetto.'],
  Shape:['Forma','La sommità è una percentuale della base. Al 100% i lati sono diritti. Lo zoccolo aggiunge una sezione sotto il rilievo. Il ripristino conserva i colori.'],
  Surface:['Superficie','L’ampiezza cambia l’altezza, non il passo. A zero il motivo non varia in altezza. Al 100% di fusione la pendenza non ha effetto. Il ripristino seleziona Onda.'],
  'Image field':['Immagine','Scegli un PNG o JPEG locale fino a 8 MiB. Il rilievo regola l’altezza e i colori usano le fasce più vicine. Disattiva entrambi per ignorare l’immagine. Rimuovila per cancellare il ritaglio.'],
  Movement:['Movimento','Puoi aggiungere da zero a otto punti. L’inclinazione si misura in gradi dalla verticale. Si sposta la sommità, non la base. Rimuovi i punti per annullarne l’effetto.'],
  Plan:['Pianta','Nella vista frontale +X va a destra e +Y in alto. Usa le frecce per spostare un punto ed Esc per annullare il trascinamento. Selezionare un pezzo non lo modifica.'],
  'Colour and materials':['Colori e materiali','Usa da una a otto fasce. Il peso presume pezzi pieni. Verifica riempimento e supporti nello slicer. I colori personalizzati non specificano un filamento.'],
  'Frame and hardware':['Telaio e viti','Il telaio è inizialmente disattivato. Il gioco di 0,2 mm per lato aggiunge 0,4 mm in totale. Le misure delle viti servono solo con i fori. Prova il campione. Portata non certificata.'],
  'Printer and keepouts':['Stampante e zone escluse','Conferma le misure utili in mm. I margini proteggono i bordi; la distanza separa i pezzi. Escludi le zone inutilizzabili. Cambiare stampante annulla la verifica.'],
  'Print layout':['Piani di stampa','Ogni piano ha le sue coordinate. Ripeti la verifica dopo una modifica. La disposizione non sposta i pezzi nel modello montato.'],
  'Assembly and documents':['Montaggio e documenti','Abbina i numeri alla vista frontale. Stampa i fogli al 100% e misura la barra di scala. Il formato carta modifica le pagine, non la geometria.'],
  'Projects, backup and sharing':['Progetti, copie e condivisione','Progetti e bozze restano nel browser. Salva una copia prima di cancellare i dati. Un link può rivelare il progetto. Tornare al pannello conserva le modifiche.'],
  'Preview and room':['Anteprima e ambiente','Zoom, luce e posizione nella stanza cambiano solo la vista. Modifica pannello chiude la stanza. Ripristina la vista per inquadrare il modello.'],
  'Export and handoff':['Esportazione','Esporta il modello accettato. Per i pezzi sui piani usa il kit. Salva il progetto OrcaSlicer e apri il file 3MF scaricato come progetto. Verifica stampante, piani e filamento prima di preparare la stampa.'],
} satisfies Record<typeof topics[number][0],[string,string]>;

export const ranges=NUMERIC_NAMES_V3.map(key=>{
  const {label,min,max,unit}=NUMERIC_RULES_V3[key];
  const percent=key==='stepBlend'||key==='topRatio';
  const scale=percent?100:1;
  return `${label}: ${min*scale}–${max*scale} ${percent?'%':unit} (${DEFAULT_PARAMETERS_V3[key]*scale})`;
});
