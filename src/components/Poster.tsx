// Poster dan backdrop dari TMDB. Jika tidak ada gambarnya, digambar dengan SVG.
import { useState } from 'react';

const IMAGES = 'https://image.tmdb.org/t/p/';

/** Alamat gambar TMDB, atau null jika tidak ada atau gagal dimuat. */
function useImage(path: string | null | undefined, size: string) {
  const [broken, setBroken] = useState<string | null>(null);
  const src = path && path !== broken ? `${IMAGES}${size}${path}` : null;
  return { src, onError: () => setBroken(path ?? null) };
}
const PALETTES = [
  ['#1f2a37', '#c2684a', '#f0dcc0'],
  ['#16302b', '#7f9c7a', '#e9e2c8'],
  ['#2b1b33', '#a7779d', '#f2d7c9'],
  ['#33201a', '#d19a4e', '#f4e6c3'],
  ['#101c2c', '#4f7fa6', '#d9e4e8'],
  ['#2a2a2a', '#8d8d86', '#e8e6df'],
  ['#3a151b', '#b94a48', '#f1d9b5'],
  ['#1d2440', '#8a83c9', '#eae6f5'],
];

function Art({ seed, w, h }: { seed: number; w: number; h: number }) {
  const [bg, mid, light] = PALETTES[(seed * 5) % PALETTES.length];
  const kind = (seed * 7) % 6;
  return (
    <>
      <rect width={w} height={h} fill={bg} />
      {kind === 0 && (<>
        <circle cx={w * 0.62} cy={h * 0.34} r={Math.min(w, h) * 0.24} fill={light} />
        <rect y={h * 0.46} width={w} height={h * 0.54} fill={mid} />
        <rect y={h * 0.56} width={w} height={h * 0.44} fill={bg} opacity="0.55" />
      </>)}
      {kind === 1 && [0.08, 0.27, 0.41, 0.66, 0.83].map((x, i) => (
        <rect key={x} x={w * x} y={h * (0.1 + (i % 3) * 0.09)} width={w * 0.09} height={h} fill={i === 2 ? light : mid} opacity={i === 2 ? 1 : 0.7} />
      ))}
      {kind === 2 && (<>
        <path d={`M${w * 0.22} ${h} V${h * 0.42} A${w * 0.28} ${h * 0.22} 0 0 1 ${w * 0.78} ${h * 0.42} V${h} Z`} fill={mid} />
        <path d={`M${w * 0.4} ${h} V${h * 0.48} A${w * 0.1} ${h * 0.09} 0 0 1 ${w * 0.6} ${h * 0.48} V${h} Z`} fill={light} />
      </>)}
      {kind === 3 && (<>
        <path d={`M0 ${h * 0.72} L${w} ${h * 0.18} V${h * 0.4} L0 ${h * 0.94} Z`} fill={mid} />
        <path d={`M0 ${h * 0.62} L${w} ${h * 0.08} V${h * 0.13} L0 ${h * 0.67} Z`} fill={light} />
      </>)}
      {kind === 4 && [0.46, 0.34, 0.22, 0.1].map((r, i) => (
        <circle key={r} cx={w * 0.5} cy={h * 0.38} r={w > h ? h * r : w * r} fill={i % 2 ? bg : i === 2 ? light : mid} />
      ))}
      {kind === 5 && Array.from({ length: 20 }, (_, i) => (
        <rect key={i} x={w * (0.12 + (i % 4) * 0.2)} y={h * (0.1 + Math.floor(i / 4) * 0.11)} width={w * 0.14} height={h * 0.08} fill={(i * 3 + seed) % 7 === 0 ? light : mid} opacity={(i + seed) % 3 === 0 ? 0.35 : 0.8} />
      ))}
    </>
  );
}

function wrap(title: string): string[] {
  const lines: string[] = [];
  for (const word of title.split(' ')) {
    const last = lines[lines.length - 1];
    if (last && `${last} ${word}`.length <= 13) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

export function Poster({ title, seed, path, className = '' }: { title: string; seed: number; path?: string | null; className?: string }) {
  const { src, onError } = useImage(path, 'w342');
  const lines = wrap(title);
  if (src) {
    return <img src={src} onError={onError} alt={`Poster ${title}`} loading="lazy" className={`block aspect-[2/3] w-full rounded-md object-cover ${className}`} />;
  }
  return (
    <svg viewBox="0 0 200 300" role="img" aria-label={`Poster ${title}`} className={`block aspect-[2/3] w-full rounded-md ${className}`}>
      <Art seed={seed} w={200} h={300} />
      <rect y={290 - lines.length * 21 - 16} width="200" height={lines.length * 21 + 26} fill="#0d0d0f" opacity="0.78" />
      {lines.map((line, i) => (
        <text key={i} x="14" y={286 - (lines.length - 1 - i) * 21} fill="#f5f5f5" fontSize={line.length > 12 ? 15 : 18} style={{ fontStretch: '115%', fontWeight: 700 }}>
          {line}
        </text>
      ))}
    </svg>
  );
}

export function Backdrop({ seed, path, className = '' }: { seed: number; path?: string | null; className?: string }) {
  const { src, onError } = useImage(path, 'w1280');
  if (src) return <img src={src} onError={onError} alt="" className={`block h-full w-full object-cover ${className}`} />;
  return (
    <svg viewBox="0 0 800 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={`block h-full w-full ${className}`}>
      <Art seed={seed} w={800} h={340} />
    </svg>
  );
}
