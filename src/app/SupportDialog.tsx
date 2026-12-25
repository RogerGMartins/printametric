// Own native modal behavior and focus. App owns the accepted support-panel state.
import { useLayoutEffect, useRef, useState } from 'react';
import {topics,italianTopics,ranges} from '../tools/wall-art/help';
import type { KeyboardEvent, RefObject } from 'react';
import license from '../../LICENSE?raw';
import { ABOUT_PARAGRAPHS, HELP_SECTIONS } from './content';
import type { SupportPanel } from './state';

type SupportDialogProps = {
  readonly it:boolean;
  readonly panel: Exclude<SupportPanel, 'none'>;
  readonly opener: RefObject<HTMLButtonElement | null>;
  readonly onDismiss: () => void;
  readonly diagnostics:string;
};

export function SupportDialog({ panel, opener, onDismiss,diagnostics,it }: SupportDialogProps) {
  const [review,setReview]=useState(''),[status,setStatus]=useState('');
  async function copy(){try{await navigator.clipboard.writeText(review);setStatus(it?'Copiato.':'Copied.');}catch{setStatus(it?'Seleziona il riepilogo e copialo manualmente.':'Select the summary and copy it manually.');}}
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const title = panel === 'help' ? it?'Guida':'Help' : it?'Informazioni':'About';

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    heading.current?.focus();
    return () => {
      // Close before App's navigation layout effect focuses the new view heading.
      // This also balances StrictMode's setup/cleanup and clears native inertness.
      element.close();
      opener.current?.focus({ preventScroll: true });
    };
  }, [panel, opener]);

  function keepTabInside(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'Tab') return;
    // These are the dialog's only tab stops. Explicit wrapping also prevents Tab
    // from leaving the document for browser chrome at the native modal boundary.
    const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button, summary, a[href]')).filter(e=>e.getClientRects().length);
    const first = controls[0];
    const last = controls[controls.length - 1];
    const atStart = document.activeElement === first || document.activeElement === heading.current
      || document.activeElement === event.currentTarget; // Backdrop clicks focus the dialog itself.
    if (event.shiftKey && atStart) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  return <dialog ref={dialog} className="support-dialog" aria-labelledby="support-title"
    onKeyDown={keepTabInside} onCancel={event => { event.preventDefault(); onDismiss(); }}>
    <div className="support-dialog-header">
      <h2 id="support-title" ref={heading} tabIndex={-1}>{title}</h2>
      <button type="button" onClick={onDismiss}>{it?'Chiudi':'Close'} {title}</button>
    </div>
    {panel === 'help'
      ? <>{topics.map(([title,text])=><details key={title} className="support-section"><summary>{it?italianTopics[title][0]:title}</summary><p>{it?italianTopics[title][1]:text}</p>
        {title==='Plan'&&<svg width="130" height="85" aria-hidden="true"><path d="M20 10v55h90m-8 -6 8 6-8 6M14 18l6-8 6 8" stroke="currentColor" fill="none"/><text x="30" y="20" fill="currentColor">+Y</text><text x="84" y="52" fill="currentColor">+X</text></svg>}
      </details>)}<details lang="en"><summary>{it?'Intervalli e valori iniziali (English)':'Parameter ranges and defaults'}</summary><p>Generator 3 and later. Factory values in parentheses. Presets can change these values.</p><ul>{ranges.map(r=><li key={r}>{r}</li>)}</ul></details>
      {it&&<p>Altre istruzioni in inglese</p>}
      {HELP_SECTIONS.map(section => <section key={section.heading} className="support-section">
        <h3 lang="en">{section.heading}</h3><p lang="en">{section.text}</p>
      </section>)}</>
      : <div className="support-about">
        {it&&<p>Licenza e riepilogo ufficiale in inglese. Uso personale, privato e non commerciale. Per altri usi consulta la licenza originale.</p>}
        {ABOUT_PARAGRAPHS.map(text => <p lang="en" key={text}>{text}</p>)}
        {it?<><details><summary>Privacy</summary><p>Informativa locale v1 · 2026-12-24. Questo browser può conservare preferenze, progetti e bozze. Cancellare i dati del sito può eliminarli. L’app scarica risorse per funzionare. La modellazione locale non invia il progetto. File, copie e link possono rivelare il progetto completo e le immagini incorporate.</p></details>
        <details><summary>Condizioni</summary><p>Uso locale v1 · 2026-12-24. Consulta la licenza. Non servono account o periodi di prova.</p></details>
        <details><summary>Contatti</summary><p>Destinatario non configurato.</p></details></>:<>
        <details><summary>Privacy</summary><p>Local notice v1 · 2026-12-24. This browser can store preferences, projects and recovery drafts. Clearing site data can remove them. The app fetches resources to run. Local modelling does not upload your design. Files, backups and shared links can expose a complete design and embedded assets.</p></details>
        <details><summary>Terms</summary><p>Local use v1 · 2026-12-24. See the license below. No account or trial is required.</p></details>
        <details><summary>Contact</summary><p>Contact destination not configured</p></details>
        </>}
        <details><summary>{it?'Assistenza':'Support'}</summary><button onClick={()=>{setReview(diagnostics);setStatus('');}}>{it?'Esamina dati diagnostici':'Review diagnostics'}</button>
          {review&&<><p>{review}</p><button onClick={copy}>{it?'Copia riepilogo verificato':'Copy reviewed summary'}</button><p role="status">{status}</p></>}</details>
        <p><a href="/licenses/THIRD_PARTY_NOTICES.md" target="_blank" rel="noreferrer">{it?'Licenze di terzi e sorgenti CAD (nuova scheda)':'Third-party licenses and CAD sources (new tab)'}</a></p>
        <details><summary>{it?'Leggi la licenza integrale (inglese)':'Read full license'}</summary><pre lang="en" className="license-text">{license}</pre></details>
      </div>}
  </dialog>;
}
