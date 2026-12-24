import { getPropArt } from '@/lib/uiArt';

/** A grey 3D picture coloured by the game: the body is multiplied with one colour, the lights take another. */
export function TintedProp({ name, color, light, size }: { name: 'crate' | 'casing'; color: string; light: string; size: number }) {
  const { body, lights } = getPropArt(name);
  const mask = (url: string) => ({ maskImage: `url(${url})`, maskSize: '100% 100%', WebkitMaskImage: `url(${url})`, WebkitMaskSize: '100% 100%' });
  return (
    <div className="pointer-events-none relative" style={{ width: size, height: size }}>
      <div className="absolute inset-0" style={{ ...mask(body), backgroundColor: color, backgroundImage: `url(${body})`, backgroundSize: '100% 100%', backgroundBlendMode: 'multiply' }} />
      <div className="absolute inset-0" style={{ ...mask(lights), backgroundColor: light }} />
    </div>
  );
}
