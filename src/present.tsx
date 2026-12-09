// CT-24: presentation mode, for screen recordings. Bigger cards, no edit control in view, and the site's name and
// address on the board itself. Notes still show or hide with the notes switch (CT-9). Nothing can change while it is
// on: the board refuses every change (App.tsx).
import { createContext, useContext } from 'react';
import { SITE_NAME, siteAddress } from './site';

export const PRESENT_KEY = 'present';

export const PresentContext = createContext(false);
export const usePresent = () => useContext(PresentContext);

/** The site's name and address, big enough to read in a compressed video. */
export function Brand() {
  return (
    <div className="brand" data-testid="brand" title="O nome e o endereço deste site.">
      <span className="brand__name">{SITE_NAME}</span>
      <span className="brand__address">{siteAddress()}</span>
    </div>
  );
}

export function PresentToggle({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      className={`present-toggle${on ? ' present-toggle--on' : ''}`}
      data-testid="present-toggle"
      aria-pressed={on}
      title={on ? 'Volta a mostrar os botões para mudar suas listas e seu time.' : 'Deixa a tela pronta para gravar um vídeo: cartões maiores, sem botões de mudar nada, e o nome e o endereço do site no quadro. Nada muda enquanto estiver ligado.'}
      onClick={() => onChange(!on)}
    >
      {on ? 'Sair da apresentação' : 'Modo apresentação'}
    </button>
  );
}
