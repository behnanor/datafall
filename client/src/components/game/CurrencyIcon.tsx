import { getResourceIcon } from '@/lib/uiArt';

type CurrencyKind = 'credits' | 'crypto' | 'ascension' | 'data';

/** The 3D resource picture, a little larger than its text box so that it stays readable in a row of small text. */
export function CurrencyIcon({ kind, className = 'h-4 w-4' }: { kind: CurrencyKind; className?: string }) {
  return <img src={getResourceIcon(kind === 'ascension' ? 'prestige' : kind)} alt="" draggable={false} className={`df-coin ${className}`} />;
}
