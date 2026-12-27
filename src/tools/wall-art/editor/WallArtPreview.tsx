import {text} from './messages.ts';
/** Renderer-only camera and lighting; printable meshes are never regenerated here. */
import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { MOUSE, TOUCH, OrthographicCamera, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { DisplayModel as ModelResult } from './live-preview.ts';

function fallback(locale:'en'|'it'){return locale==='it'?<div className="empty-preview"><h2>Anteprima 3D non disponibile</h2><p>Quando il motore CAD è pronto puoi modificare le impostazioni, verificare il modello ed esportarlo.</p></div>:<div className="empty-preview"><h2>3D preview unavailable</h2><p>Model settings, validation, and exports remain available when CAD is ready.</p></div>;}
class PreviewBoundary extends Component<{ locale: 'en'|'it'; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? fallback(this.props.locale) : this.props.children; }
}
const cameraActions = ['Fit view','Front view','Isometric view','Rotate left','Rotate right','Zoom in','Zoom out','Side view','Pitch up','Pitch down','Pan left','Pan right','Pan up','Pan down'] as const;
type CameraAction=typeof cameraActions[number];
type Selection={id:string;pick:(id:string)=>void;centre?:{x:number;y:number;move:(x:number,y:number)=>void;commit:()=>void}|undefined}|undefined;
function Scene({ result, action, wire, light, offset, pan, selection }: { result: ModelResult; action: { name: CameraAction; sequence: number };wire:boolean;light:number|null;offset:number;pan:boolean;selection?:Selection }) {
  const { camera, gl, size, invalidate } = useThree();
  const [controls, setControls] = useState<OrbitControls | null>(null);
  const consumedAction = useRef<{ camera: OrthographicCamera; sequence: number } | null>(null);
  const previousFit=useRef(0);
  const dragging=useRef(false),centre=selection?.centre;
  useEffect(()=>{
    function cancel(){dragging.current=false;if(controls)controls.enabled=true;}
    gl.domElement.addEventListener('pointercancel',cancel);
    return()=>{cancel();gl.domElement.removeEventListener('pointercancel',cancel);};
  },[gl,controls,Boolean(centre)]);
  useEffect(() => {
    camera.up.set(0, 0, 1);
    const orbit = new OrbitControls(camera, gl.domElement);
    orbit.minPolarAngle=.000001;orbit.maxPolarAngle=Math.PI-.000001;
    const redraw = () => invalidate();
    orbit.addEventListener('change', redraw); setControls(orbit);
    return () => { orbit.removeEventListener('change', redraw); orbit.dispose(); };
  }, [camera, gl, invalidate]);
  useEffect(() => {
    if (!controls) return;
    controls.mouseButtons.LEFT = pan ? MOUSE.PAN : MOUSE.ROTATE;
    controls.touches.ONE = pan ? TOUCH.PAN : TOUCH.ROTATE;
  }, [controls, pan]);
  useEffect(() => {
    if (!(camera instanceof OrthographicCamera) || !controls) return;
    const [x, y, z] = result.bounds.max.map((value, index) => value - result.bounds.min[index]!);
    const radius = Math.hypot(x!, y!, z!+offset) / 2;
    const target = new Vector3(...result.bounds.min).add(new Vector3(...result.bounds.max)).multiplyScalar(0.5);
    target.z+=offset/2;
    const fit=Math.min(size.width,size.height)/(radius*2.35);
    controls.minZoom=fit/20;controls.maxZoom=fit*10;
    const zoom = action.name === 'Zoom in' || action.name === 'Zoom out';
    const rotate = action.name === 'Rotate left' || action.name === 'Rotate right';
    // A new camera needs framing. Model/viewport updates must not replay a button
    // command, including when StrictMode reconnects the orbit controls.
    if (consumedAction.current?.camera !== camera || (action.name.endsWith('view') && consumedAction.current.sequence!==action.sequence)) {
      controls.target.copy(target);
      camera.position.copy(target).add(action.name === 'Front view' ? new Vector3(0, -0.001, radius * 3) : action.name==='Side view'?new Vector3(radius*3,0,0):new Vector3(radius * 0.6, -radius * 1.25, radius * 2.6));
      camera.zoom = fit;
    } else if (consumedAction.current.sequence !== action.sequence) {
      if (zoom) camera.zoom = Math.max(controls.minZoom, Math.min(controls.maxZoom, camera.zoom * (action.name === 'Zoom in' ? 1.2 : 1 / 1.2)));
      else if (rotate) camera.position.sub(controls.target).applyAxisAngle(new Vector3(0, 0, 1), action.name === 'Rotate left' ? Math.PI / 12 : -Math.PI / 12).add(controls.target);
      else if(action.name.startsWith('Pitch')){
        const polar=controls.getPolarAngle();
        const next=Math.max(.000001,Math.min(Math.PI-.000001,polar+(action.name==='Pitch up'?-1:1)*Math.PI/12));
        camera.position.sub(controls.target).applyAxisAngle(new Vector3(1,0,0).applyQuaternion(camera.quaternion),polar-next).add(controls.target);
      }else{
        const delta=new Vector3(action.name==='Pan left'?-size.width:action.name==='Pan right'?size.width:0,action.name==='Pan up'?size.height:action.name==='Pan down'?-size.height:0,0).multiplyScalar(.1/camera.zoom).applyQuaternion(camera.quaternion);
        camera.position.add(delta);controls.target.add(delta);
      }
    }
    if(consumedAction.current?.camera===camera&&consumedAction.current.sequence===action.sequence&&previousFit.current>0&&fit<previousFit.current*.85)
      camera.zoom*=fit/previousFit.current;
    previousFit.current=fit;
    consumedAction.current = { camera, sequence: action.sequence };
    // Enclose the current bounds even when a smaller model retains the old camera
    // distance and orbit target. This also covers subsequent pointer rotations.
    camera.near = 0.1;
    camera.far = camera.position.distanceTo(controls.target) + controls.target.distanceTo(target) + radius + 1;
    camera.updateProjectionMatrix(); controls.update(); invalidate();
  }, [action, result, camera, controls, size.width, size.height, invalidate,offset]);
  const {min,max}=result.bounds;
  const span=Math.max(max[0]-min[0],max[1]-min[1]);
  const angle=(light??120)*Math.PI/180;
  return <><ambientLight intensity={light===null?1.5:.8} /><directionalLight position={light===null?[-300,-500,800]:[800*Math.cos(angle),800*Math.sin(angle),450]} intensity={3} />
    <gridHelper args={[span*1.6,16,0x7285a5,0x8494ae]} rotation={[Math.PI/2,0,0]}
      position={[(min[0]+max[0])/2,(min[1]+max[1])/2,min[2]-0.1]}
      material-transparent material-opacity={0.38} material-depthWrite={false}/>
    <Parts result={result} wire={wire} offset={offset} selection={selection}/>
    {centre&&<mesh position={[centre.x,centre.y,0]} renderOrder={100}
      onPointerDown={event=>{
        if(!controls||event.button!==0)return;
        event.stopPropagation();(event.target as Element).setPointerCapture(event.pointerId);
        controls.enabled=false;dragging.current=true;
      }} onPointerMove={event=>{
        const {origin,direction}=event.ray;
        if(!dragging.current||Math.abs(direction.z)<.01)return;
        event.stopPropagation();
        centre.move(origin.x-origin.z*direction.x/direction.z,origin.y-origin.z*direction.y/direction.z);
      }} onPointerUp={event=>{
        if(!dragging.current)return;
        event.stopPropagation();dragging.current=false;if(controls)controls.enabled=true;
        (event.target as Element).releasePointerCapture(event.pointerId);centre.commit();
      }} onClick={event=>event.stopPropagation()}>
      <sphereGeometry args={[Math.max(5,8/camera.zoom),16,12]}/><meshBasicMaterial color="#ff7024" transparent depthTest={false}/>
    </mesh>}
  </>;
}
function Parts({result,wire=false,offset=0,selection}:{result:ModelResult;wire?:boolean;offset?:number;selection?:Selection}){
  return <>{result.parts.map((part,i) => <group key={`${result.revision}-${part.id}`} position={[part.translation[0],part.translation[1],part.translation[2]+offset*(i%2)]}>
      {(wire||selection?.id===part.id?[false,true]:[false]).map(edges=><mesh key={String(edges)} onClick={event=>{event.stopPropagation();if(event.delta<=3&&event.button===0)selection?.pick(part.id);}}><bufferGeometry onUpdate={geometry => geometry.computeVertexNormals()}>
        <bufferAttribute attach="attributes-position" args={[part.mesh.positions, 3]} />
        <bufferAttribute attach="index" args={[part.mesh.indices, 1]} />
      </bufferGeometry>{edges?<meshBasicMaterial color="#192636" wireframe/>:<meshStandardMaterial polygonOffset={wire} polygonOffsetFactor={1} polygonOffsetUnits={1} color={part.material?.colour??'#b5bcc7'} roughness={0.85} flatShading />}</mesh>)}
    </group>)}
  </>;
}
function Room({result,locale}:{result:ModelResult;locale:'en'|'it'}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [height,setHeight]=useState(1500),[open,setOpen]=useState(false);
  const {min,max}=result.bounds,w=max[0]-min[0],h=max[1]-min[1];
  const fits=height%10===0&&w<=3000&&height>=h/2&&height+h/2<=2400;
  useEffect(()=>{
    function sync(){
      const active=location.hash==='#design?mode=room';
      if(!active)dialog.current?.close();
      setOpen(active);
    }
    sync();window.addEventListener('hashchange',sync);
    return ()=>window.removeEventListener('hashchange',sync);
  },[]);
  useEffect(()=>{if(open)dialog.current?.showModal();},[open]);
  function enter(){history.pushState({...history.state,room:true},'','#design?mode=room');setOpen(true);}
  function exit(){if(dialog.current?.open){dialog.current.close();setOpen(false);if(history.state?.room)history.back();else history.replaceState(history.state,'','#design');}}
  return <><button onClick={enter}>{text(locale,"Room view")}</button>
    {open&&<dialog className="support-dialog room-view" ref={dialog} aria-label={text(locale,"Room view")} onKeyDown={e=>{if(e.key==='Escape')e.stopPropagation();}} onCancel={e=>{e.preventDefault();exit();}}>
      <div className="support-dialog-header"><h2>{text(locale,"Room view")}</h2><button onClick={exit}>{text(locale,"Exit")}</button><button onClick={exit}>{text(locale,"Edit panel")}</button></div>
      <p>{text(locale,"Preview only · Wall 3000 × 2400 mm · Art")} {w.toFixed(1)} × {h.toFixed(1)} mm</p>
      <label className="parameter-field">{text(locale,"Centre above floor (mm)")}<input type="number" min={0} max={2400} step={10} defaultValue={1500} onChange={e=>setHeight(e.target.valueAsNumber)}/></label>
      {!fits?<p role="alert">{text(locale,"The art must fit on the wall. Set a height in 10 mm steps.")}</p>:<div className="room-wall">
        <Canvas orthographic frameloop="demand" camera={{position:[0,0,3000],far:5000}} fallback={fallback(locale)}>
          <Wall result={result} height={height}/>
        </Canvas>
      </div>}
    </dialog>}</>;
}
function Wall({result,height}:{result:ModelResult;height:number}){
  const {camera,size,invalidate}=useThree();
  useEffect(()=>{camera.zoom=Math.min(size.width/3000,size.height/2400);camera.updateProjectionMatrix();invalidate();},[camera,size,invalidate]);
  const {min,max}=result.bounds;
  return <><ambientLight intensity={1.5}/><directionalLight position={[-300,400,600]} intensity={3}/>
    <mesh position={[0,0,-1]}><planeGeometry args={[3000,2400]}/><meshBasicMaterial color="#e3ded6"/></mesh>
    <group position={[-(min[0]+max[0])/2,height-1200-(min[1]+max[1])/2,-min[2]]}><Parts result={result}/></group>
  </>;
}
export function WallArtPreview({ result,locale,selection }: { result: ModelResult | null;locale:'en'|'it';selection?:Selection }) {
  const [action, setAction] = useState({ name: 'Fit view' as CameraAction, sequence: 0 });
  const [contextLost, setContextLost] = useState(false);
  const [pan,setPan]=useState(false),[tools,setTools]=useState(false);
  const toggle=useRef<HTMLButtonElement>(null);
  function closeTools(){setTools(false);toggle.current?.focus();}
  const [wire,setWire]=useState(false),[presentation,setPresentation]=useState(false),[light,setLight]=useState(120);
  const [exploded,setExploded]=useState(false),[distance,setDistance]=useState(20);
  const run=(name:CameraAction)=>setAction(previous=>({name,sequence:previous.sequence+1}));
  if (!result) return <div className="empty-preview"><h2>{text(locale,"Preparing your wall art")}</h2><p>{text(locale,"Loading the CAD engine and checking each part.")}</p></div>;
  return <div className="model-preview" onKeyDown={e=>{if(tools&&e.key==='Escape')closeTools();}}>
    <div className="model-canvas" role="img" aria-label={locale==='it'?`Pannello assemblato, ${result.parts.length} parti separate. Millimetri.`:`Wall art assembly, ${result.parts.length} separate parts. Millimeters.`}>
      {contextLost ? <>{fallback(locale)}<button onClick={()=>setContextLost(false)}>{text(locale,"Restore preview")}</button></> : <PreviewBoundary locale={locale}><Canvas orthographic frameloop="demand" dpr={[1, 2]} gl={{ preserveDrawingBuffer: true }} fallback={fallback(locale)}
        onCreated={({ gl }) => { gl.domElement.addEventListener('webglcontextlost', () => setContextLost(true), { once: true }); }}>
        <Scene result={result} action={action} pan={pan} wire={wire} light={presentation?light:null} offset={exploded?distance:0} selection={selection}/>
      </Canvas></PreviewBoundary>}
    </div>
    <div className="camera-actions" role="group" aria-label={text(locale,"Preview camera")}>
      <button aria-pressed={!pan} onClick={()=>setPan(false)}>{locale==='it'?'Orbita':'Orbit'}</button>
      <button aria-pressed={pan} onClick={()=>setPan(true)}>{locale==='it'?'Sposta':'Pan'}</button>
      <button onClick={()=>run('Fit view')}>{text(locale,'Fit view')}</button>
      <button ref={toggle} aria-expanded={tools} aria-controls="display-options" onClick={()=>setTools(!tools)}>{text(locale,"View tools")}</button>
    </div>
    <aside hidden={!tools} id="display-options">
      <div className="support-dialog-header"><h2>{text(locale,"Preview only")}</h2><button onClick={closeTools}>{text(locale,"Close tools")}</button></div>
      <div className="view-buttons">{cameraActions.slice(1).map(name=><button key={name} onClick={()=>run(name)}>{text(locale,name)}</button>)}
        <Room locale={locale} result={result}/>
      </div>
      <p><label><input type="checkbox" checked={wire} onChange={()=>setWire(!wire)}/> {text(locale,"Wireframe")} </label></p>
      <p><label><input type="checkbox" checked={presentation} onChange={()=>setPresentation(!presentation)}/> {text(locale,"Presentation light")} </label></p>
      {presentation&&<label className="parameter-field">{text(locale,"Light azimuth (")}{light}°)<input type="range" min={0} max={360} step={5} value={light} onChange={e=>setLight(e.target.valueAsNumber)}/></label>}
      <p><label><input type="checkbox" checked={exploded} onChange={()=>setExploded(!exploded)}/> {text(locale,"Exploded view")} </label></p>
      {exploded&&<label className="parameter-field">{text(locale,"Separate alternate parts (")}{distance} mm)<input type="range" min={0} max={100} step={5} value={distance} onChange={e=>setDistance(e.target.valueAsNumber)}/></label>}
    </aside>
  </div>;
}
