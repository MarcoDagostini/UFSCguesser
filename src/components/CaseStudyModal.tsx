import { useEffect } from 'react';
import { BookOpen, Calculator, Compass, Layers, Map, ShieldCheck, X } from 'lucide-react';

export interface CaseStudyModalProps {
  open: boolean;
  onClose: () => void;
}

const SCORING_TABLE = [
  { dist: '0 m', score: '5.000', ref: 'Coordenada exata', color: 'text-[#6cd42a]' },
  { dist: '15 m', score: '5.000', ref: 'Mesma fachada / entrada (zona 5K)', color: 'text-[#6cd42a]' },
  { dist: '50 m', score: '4.482', ref: 'Outra ala do mesmo bloco (ex: CTC)', color: 'text-[#86efac]' },
  { dist: '100 m', score: '3.834', ref: 'Prédio vizinho (Reitoria ↔ Praça)', color: 'text-[#feca57]' },
  { dist: '250 m', score: '2.399', ref: 'Centro adjacente (CCE ↔ CFH)', color: 'text-[#fb923c]' },
  { dist: '500 m', score: '1.098', ref: 'Metade do campus (CTC ↔ CDS)', color: 'text-[#fb923c]' },
  { dist: '1.000 m', score: '230', ref: 'Ponta a ponta (HU ↔ CDS)', color: 'text-[#ff5252]' },
  { dist: '1.600 m', score: '35', ref: 'Extensão máxima da Trindade', color: 'text-[#ff5252]' },
];

export function CaseStudyModal({ open, onClose }: CaseStudyModalProps) {
  useEffect(() => {
    if (!open) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-modal-title"
      onClick={onClose}
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-pop-in flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#16142c] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 bg-[#0d0c1d]/70 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#7c5cff]/40 bg-[#7c5cff]/18 text-[#c4b5fd]">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="case-study-modal-title"
                className="font-display text-lg font-black tracking-tight text-white italic sm:text-xl"
              >
                ESTUDO DE CASO — GEOGUESSR &amp; UFSCGUESSR
              </h2>
              <p className="text-xs text-slate-400">
                Arquitetura UX, calibração matemática de pontuação e stack 100% gratuita
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar estudo de caso"
            className="cursor-pointer rounded-xl p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5 text-sm text-slate-300">
          {/* 1. UX Anatomy */}
          <section className="space-y-2.5">
            <h3 className="font-display flex items-center gap-2 text-xs font-extrabold tracking-widest text-[#c4b5fd] uppercase">
              <Compass className="h-4 w-4 text-[#7c5cff]" />
              1. Anatomia da Interface GeoGuessr
            </h3>
            <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
              O UFSCGuessr transporta o loop clássico do GeoGuessr para a escala hiperlocal do{' '}
              <strong className="text-white">Campus Trindade (~1,6 km)</strong>: cena imersiva em
              100% da viewport, bússola horizontal sincronizada ao arrasto em tempo real, HUD
              inclinada no topo direito, controles laterais (zoom, reset, dicas) e minimapa
              compacto no canto inferior direito que expande suavemente no hover com opção de fixar
              (<strong className="text-white">Pin</strong>) e alternar entre{' '}
              <strong className="text-white">OpenStreetMap</strong> e{' '}
              <strong className="text-white">Satélite</strong>.
            </p>
          </section>

          {/* 2. Scoring Formula */}
          <section className="rounded-2xl border border-white/10 bg-[#0d0c1d]/75 p-4">
            <h3 className="font-display mb-2 flex items-center gap-2 text-xs font-extrabold tracking-widest text-[#feca57] uppercase">
              <Calculator className="h-4 w-4" />
              2. Fórmula de Pontuação Calibrada (Campus Trindade)
            </h3>
            <p className="text-xs leading-relaxed text-slate-300">
              A distância geodésica é medida em metros pela fórmula de{' '}
              <strong className="text-white">Haversine</strong> (R = 6.371.000 m). Para evitar a
              punição excessiva da curva mundial em um campus de 1,6 km, adotamos uma zona contínua
              de <strong className="text-[#6cd42a]">5K perfeito até 15 m</strong> e decaimento
              exponencial suave com escala <code className="font-mono-num text-[#feca57]">S = 320 m</code>:
            </p>

            <div className="font-mono-num my-3 overflow-x-auto rounded-xl border border-white/10 bg-[#16142c] px-4 py-2.5 text-xs text-[#e2e8f0]">
              Score(d) = d ≤ 15 m ? 5000 : round(5000 × exp(-(d - 15) / 320))
            </div>

            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {SCORING_TABLE.map((row) => (
                <div
                  key={row.dist}
                  className="flex items-center justify-between gap-2 rounded-lg border border-white/6 bg-[#16142c]/80 px-3 py-1.5 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num w-14 font-bold text-white">{row.dist}</span>
                    <span className="text-[11px] text-slate-400">{row.ref}</span>
                  </div>
                  <span className={`font-mono-num shrink-0 font-bold ${row.color}`}>
                    {row.score}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Free Architecture */}
          <section className="space-y-3">
            <h3 className="font-display flex items-center gap-2 text-xs font-extrabold tracking-widest text-[#86efac] uppercase">
              <ShieldCheck className="h-4 w-4 text-[#6cd42a]" />
              3. Arquitetura 100% Gratuita (Zero API Key, Zero Billing)
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-[#0d0c1d]/75 p-4">
                <div className="mb-1.5 flex items-center gap-2 text-xs font-bold text-white">
                  <Map className="h-4 w-4 text-[#6cd42a]" />
                  Leaflet + OSM &amp; Esri World Imagery
                </div>
                <p className="text-xs leading-relaxed text-slate-400">
                  Substitui a Google Maps API (que exige cartão de crédito e cobra acima da cota
                  mensal) por <strong className="text-slate-200">Leaflet</strong> travado com{' '}
                  <code className="font-mono-num text-[#c4b5fd]">maxBounds</code> no Campus
                  Trindade, combinando rótulos de prédios do OpenStreetMap e visão aérea nítida do
                  satélite Esri.
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#0d0c1d]/75 p-4">
                <div className="mb-1.5 flex items-center gap-2 text-xs font-bold text-white">
                  <Layers className="h-4 w-4 text-[#967bff]" />
                  Visualizador Curado + Grafo Move
                </div>
                <p className="text-xs leading-relaxed text-slate-400">
                  O carro do Street View não cobre pátios internos, cantinas nem o Bosque do CFH. O
                  UFSCGuessr usa <strong className="text-slate-200">22 fotos reais verificadas</strong>{' '}
                  (Wikimedia Commons e acervos UFSC) conectadas por um grafo geográfico com rumo em
                  graus para aplicar <strong className="text-slate-200">Move</strong>,{' '}
                  <strong className="text-slate-200">No Move</strong> e{' '}
                  <strong className="text-slate-200">NMPZ</strong> nativamente.
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-[#0d0c1d]/70 px-6 py-3.5 text-xs text-slate-400">
          <span>Documentação completa em docs/estudo-de-caso-geoguessr.md</span>
          <button
            type="button"
            onClick={onClose}
            className="btn-guess cursor-pointer rounded-xl px-5 py-2 text-xs"
          >
            FECHAR
          </button>
        </div>
      </div>
    </div>
  );
}

export default CaseStudyModal;
