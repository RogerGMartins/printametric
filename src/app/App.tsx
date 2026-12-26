// Compose shell state, browser lifecycles, and tool content. Shared UI only sends actions.
import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import type { bootstrapFoundation } from './bootstrap';
import { WORKSPACE_VIEWS } from './content';
import {usePrintKit} from '../tools/wall-art/editor/PrintKit';
import { VIEW_TITLES } from './navigation';
import type { NavigationUpdate } from './navigation';
import { transitionFoundation, validatePreference } from './state';
import type { PreferenceField, View } from './state';
import { applyColorScheme, effectiveScheme, readSystemScheme, subscribeSystemScheme, THEME_NOTICES, writeThemePreference } from './theme';
import { Workspace } from '../shared/workspace/Workspace';
import { WALL_ART_CONTENT } from '../tools/wall-art/content';
import { SupportDialog } from './SupportDialog';
import {language,languageKey,type Choice} from './language';
import { ThemeControl } from './ThemeControl';
import { useWallArt } from '../tools/wall-art/editor/useWallArt';
import { WallArtControls, WallArtNotice } from '../tools/wall-art/editor/WallArtControls';
import { WallArtWorkspacePreview } from '../tools/wall-art/editor/WallArtWorkspacePreview';

type AppProps = ReturnType<typeof bootstrapFoundation>;
const matchMedia = (query: string) => window.matchMedia(query);

export function App({ initialState, initialSystemScheme, navigation, languagePreference }: AppProps) {
  const [languageState,setLanguage]=useState(languagePreference);
  const [browser,setBrowser]=useState(navigator.language);
  const locale=language(languageState.choice,browser),it=locale==='it';
  useEffect(()=>{
    const update=()=>setBrowser(navigator.language);
    window.addEventListener('languagechange',update);
    return ()=>window.removeEventListener('languagechange',update);
  },[]);
  useLayoutEffect(()=>{document.documentElement.lang=locale;},[locale]);
  function choose(choice:Choice){
    try{localStorage.setItem(languageKey,choice);setLanguage({choice,failed:false});}
    catch{setLanguage({choice,failed:true});}
  }
  const wallArt = useWallArt(locale);
  const modelFocus = useRef<string | null>(null);
  const [state, dispatch] = useReducer(transitionFoundation, initialState, initial => ({
    ...initial, preferences: {...initial.preferences, settingsOpen: matchMedia('(min-width: 960px)').matches},
  }));
  const [systemScheme, setSystemScheme] = useState(initialSystemScheme);
  const main = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const focusHeading = useRef(false);
  const helpButton = useRef<HTMLButtonElement>(null);
  const aboutButton = useRef<HTMLButtonElement>(null);
  const { preferences, fieldErrors, navigationNotice, storageNotice } = state;
  const scheme = effectiveScheme(preferences.themePreference, systemScheme);
  const designView = preferences.view === 'design';
  const kit=usePrintKit(wallArt,preferences.view,locale);
  const titles={design:'Progetto','print-layout':'Piano di stampa',assembly:'Montaggio'};
  const title=it?titles[preferences.view]:WORKSPACE_VIEWS.find(view=>view.id===preferences.view)?.label??'Design';
  const model = wallArt.snapshot.accepted?.result;
  useLayoutEffect(() => {
    if (preferences.settingsOpen && modelFocus.current) {
      const input=document.getElementById(modelFocus.current);
      for(let parent=input?.parentElement;parent;parent=parent.parentElement){
        if(parent instanceof HTMLDetailsElement)parent.open=true;
      }
      input?.scrollIntoView({block:'nearest'});input?.focus(); modelFocus.current = null;
    }
  });

  const applyNavigation = useCallback((update: NavigationUpdate) => {
    focusHeading.current = update.focusHeading;
    dispatch({ type: 'navigation', view: update.view, notice: update.notice ?? null, closePanel: update.closePanel });
  }, []);
  useEffect(() => navigation.subscribe(applyNavigation), [navigation, applyNavigation]);
  useEffect(() => subscribeSystemScheme(preferences.themePreference, matchMedia, setSystemScheme), [preferences.themePreference]);
  useLayoutEffect(() => applyColorScheme(document.documentElement, scheme), [scheme]);
  useLayoutEffect(() => { document.title = it?`${title} · Printametric`:VIEW_TITLES[preferences.view]; }, [preferences.view,it,title]);
  // Consume each navigation request after commit, including clicks on the active view.
  // Initial rendering and unrelated settings never request heading focus.
  useLayoutEffect(() => {
    if (focusHeading.current) {
      focusHeading.current = false;
      heading.current?.focus();
    }
  });

  function changePreference(field: PreferenceField, value: unknown) {
    dispatch({ type: 'preference', field, value });
    if (field !== 'themePreference') return;
    const result = validatePreference('themePreference', value);
    if (!result.ok) return;
    // Refresh the OS snapshot on System selection; persistence is action-only.
    if (result.value === 'system') setSystemScheme(readSystemScheme(matchMedia));
    const write = writeThemePreference(result.value, () => window.localStorage);
    if (write.ok || write.reason === 'storage') dispatch({ type: 'storage-notice', notice: write.notice });
  }

  function navigate(event: MouseEvent<HTMLAnchorElement>, view: View) {
    // Preserve ordinary browser open-in-new-tab/window behavior for modified clicks.
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const result = navigation.navigate(view);
    if (result.ok) applyNavigation(result.value);
  }

  const themeDescription = [storageNotice ? 'theme-notice' : '', fieldErrors.themePreference ? 'theme-error' : ''].filter(Boolean).join(' ') || undefined;
  return (
    <>
      <a className="skip-link" href="#workspace" onClick={event => {
        event.preventDefault();
        main.current?.focus();
      }}>{it?'Vai all’area di lavoro':'Skip to workspace'}</a>
      <div className="app-shell">
        <header className="app-header">
          <div className="brand">Printametric<span>{it?'Arte da parete':'Wall art'}</span></div>
          <nav className="workspace-navigation" aria-label={it?'Viste':'Workspace views'}>
            {WORKSPACE_VIEWS.map(view => <a key={view.id} href={`#${view.id}`}
              aria-current={preferences.view === view.id ? 'page' : undefined}
              onClick={event => navigate(event, view.id)}>{it?titles[view.id]:view.label}</a>)}
          </nav>
          <div className="header-actions">
            <select aria-label={it?'Lingua':'Language'} value={languageState.choice} onChange={e=>choose(e.target.value as Choice)}>
              <option value="auto">{it?'Browser':'Browser'}</option><option value="en">English</option><option value="it">Italiano</option>
            </select>
            <ThemeControl it={it} preference={preferences.themePreference} scheme={scheme} description={themeDescription}
              invalid={Boolean(fieldErrors.themePreference)} onChange={value => changePreference('themePreference', value)} />
            <button ref={helpButton} type="button" onClick={() => changePreference('supportPanel', 'help')}>{it?'Guida':'Help'}</button>
            <button ref={aboutButton} type="button" onClick={() => changePreference('supportPanel', 'about')}>{it?'Informazioni':'About'}</button>
          </div>
        </header>
        <main id="workspace" ref={main} tabIndex={-1}>
          <Workspace it={it} content={WALL_ART_CONTENT[preferences.view]} preferences={preferences} errors={fieldErrors} onChange={changePreference}
            {...(designView ? { preview: <WallArtWorkspacePreview editor={wallArt} />, previewStatus: wallArt.live&&!wallArt.plan ? `${it?'Anteprima rapida':'Live draft'} · ${wallArt.live.parts.length} ${it?'parti':'parts'}` : model ? `Preview · ${model.parts.length} parts · mm` : 'Preview · Preparing model',
              controls: <WallArtControls editor={wallArt}>{kit.controls}</WallArtControls>, summaries: model ? { Dimensions: model.bounds.max.map((value, index) => Number((value - model.bounds.min[index]!).toFixed(3))).join(' × ') + ' mm', Parts: String(model.parts.length), Plates: String(kit.count??'Not available') } : {} } : {controls:kit.controls,preview:kit.preview,previewStatus:kit.count?`${kit.count} plates · mm`:'Check fit in Workspace settings',summaries:kit.count?{Plates:String(kit.count)}:{}})}
            title={title} headingRef={heading}
            availability={it?'Conferma i limiti della stampante e verifica le dimensioni per vedere i piatti e il montaggio.':'Confirm printer limits and check fit to review plates and assembly.'} notices={<>
            {designView && <WallArtNotice editor={wallArt} review={field => { modelFocus.current = field?`wall-art-${field}`:'wall-art-controls-title'; changePreference('settingsOpen', true); }} />}
            {languageState.failed&&<section className="notice" role="status">{it?'Memoria lingua non disponibile.':'Language storage unavailable.'} <button onClick={()=>choose(languageState.choice)}>{it?'Riprova':'Retry language storage'}</button></section>}
            {navigationNotice && <section className="notice"><h2>View notice</h2><p>{navigationNotice}</p></section>}
            {storageNotice && <section className="notice"><h2>Theme notice</h2><p id="theme-notice">{THEME_NOTICES[storageNotice]}</p>
              <button type="button" onClick={() => changePreference('themePreference', preferences.themePreference)}>Retry theme storage</button>
            </section>}
            {fieldErrors.themePreference && <section className="notice field-error"><h2>Error</h2><p id="theme-error">{fieldErrors.themePreference}</p></section>}
            {fieldErrors.view && <section className="notice field-error"><h2>Error</h2><p>{fieldErrors.view}</p></section>}
          </>} />
        </main>
      </div>
      {preferences.supportPanel !== 'none' && <SupportDialog panel={preferences.supportPanel} it={it}
        diagnostics={`Printametric · Generator ${wallArt.snapshot.accepted?.definition.generatorVersion??'–'} · Parts ${model?.parts.length??0} · Plates ${kit.count??0}`}
        opener={preferences.supportPanel === 'help' ? helpButton : aboutButton}
        onDismiss={() => changePreference('supportPanel', 'none')} />}
    </>
  );
}
