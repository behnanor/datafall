import { memo, type Ref } from 'react';
import { formatNumber } from '@/lib/useGame';
import { useLiveResource, type LiveResources } from '@/lib/liveResources';
import { getUiIcon, type UiIcon } from '@/lib/uiArt';
import { CurrencyHelp, type CurrencyHelpKind } from './CurrencyHelp';
import type { Language } from '@/lib/i18n';

function Counter({ field, icon, accent, label, help, language, highlight = false, valueRef }: {
  field: 'data' | 'credits' | 'crypto';
  icon: UiIcon;
  accent: string;
  label: string;
  help: CurrencyHelpKind;
  language: Language;
  highlight?: boolean;
  valueRef?: Ref<HTMLElement>;
}) {
  const amount = useLiveResource(field);
  const perSecond = useLiveResource(`${field}PerSecond` as keyof LiveResources);
  return (
    <div className={`df-hud ${accent} ${highlight ? 'tutorial-highlight' : ''}`} data-testid={`hud-${field}`}>
      <img src={getUiIcon(icon)} alt="" draggable={false} />
      <div className="min-w-[6.2rem]">
        <b ref={valueRef} className="origin-left">{formatNumber(field === 'crypto' && amount < 1000 ? amount : Math.floor(amount))}</b>
        <small>
          <span className="first-letter:uppercase inline-block">{label}</span>
          <CurrencyHelp kind={help} language={language} className="pointer-events-auto" />
          {perSecond > 0 && <span className="ml-auto pl-2 font-semibold text-emerald-300">+{formatNumber(perSecond)}/s</span>}
        </small>
      </div>
    </div>
  );
}

/** Data, Nodes and Crypto with their income: the one place on the screen that shows them. */
export const ResourceHud = memo(function ResourceHud({ language, labels, showCrypto, tutorialHighlight, dataRef }: {
  language: Language;
  labels: { data: string; nodes: string; crypto: string };
  showCrypto: boolean;
  tutorialHighlight?: string | null;
  dataRef?: Ref<HTMLElement>;
}) {
  return (
    <div className="pointer-events-none absolute left-1/2 top-3 z-20 flex max-w-[98%] -translate-x-1/2 gap-2" data-testid="resource-hud">
      <Counter field="data" icon="data" accent="df-c-cyan" help="data" label={labels.data} language={language} valueRef={dataRef} highlight={tutorialHighlight === 'data_display'} />
      <Counter field="credits" icon="nodes" accent="df-c-amber" help="credits" label={labels.nodes} language={language} />
      {showCrypto && <Counter field="crypto" icon="crypto" accent="df-c-red" help="crypto" label={labels.crypto} language={language} highlight={tutorialHighlight === 'crypto_display'} />}
    </div>
  );
});
