export interface ShadowLayer {
  id: string;
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: string;
  opacity: number;
  inset: boolean;
}

export interface GradientStop {
  id: string;
  color: string;
  position: number; // 0..100
}

export type NeuLightCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
export type NeuSurfaceStyle = 'flat' | 'concave' | 'convex';
export type ButtonVariant = 'solid' | 'outline' | 'ghost' | 'gradient';

export function normalizeHexColor(input: string, fallback = '#4f46e5'): string {
  const s = input.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toLowerCase();
  const short = /^#([0-9a-fA-F]{3})$/.exec(s);
  if (short) {
    const [r, g, b] = short[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(s)) return `#${s.toLowerCase()}`;
  return fallback;
}

export function hexToRgb(hex: string, fallback = '#000000'): [number, number, number] {
  const safe = normalizeHexColor(hex, fallback);
  return [
    parseInt(safe.slice(1, 3), 16),
    parseInt(safe.slice(3, 5), 16),
    parseInt(safe.slice(5, 7), 16),
  ];
}

export function adjustHex(hex: string, amount: number): string {
  const [r, g, b] = hexToRgb(hex);
  const clamp = (n: number) => Math.min(255, Math.max(0, n));
  return (
    '#' +
    [clamp(r + amount), clamp(g + amount), clamp(b + amount)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function getContrastingTextColor(bgHex: string): string {
  const [r, g, b] = hexToRgb(bgHex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.55 ? '#1e293b' : '#f8fafc';
}

export function buildBoxShadowCss(layers: ShadowLayer[]): {
  cssValue: string;
  tailwindClass: string;
} {
  if (layers.length === 0) {
    return { cssValue: 'none', tailwindClass: 'shadow-none' };
  }
  const parts = layers.map((l) => {
    const [r, g, b] = hexToRgb(l.color);
    return `${l.inset ? 'inset ' : ''}${l.x}px ${l.y}px ${l.blur}px ${l.spread}px rgba(${r}, ${g}, ${b}, ${l.opacity})`;
  });
  const cssValue = parts.join(', ');
  const twParts = layers.map((l) => {
    const [r, g, b] = hexToRgb(l.color);
    return `${l.inset ? 'inset_' : ''}${l.x}px_${l.y}px_${l.blur}px_${l.spread}px_rgba(${r},${g},${b},${l.opacity})`;
  });
  return {
    cssValue,
    tailwindClass: `shadow-[${twParts.join(',')}]`,
  };
}

export function buildGradientCode(params: {
  type: 'linear' | 'radial' | 'conic';
  angle: number;
  stops: GradientStop[];
}): { cssValue: string; tailwindClass: string } {
  const ordered = [...params.stops].sort((a, b) => a.position - b.position);
  const stopList = ordered
    .map((s) => `${normalizeHexColor(s.color)} ${Math.max(0, Math.min(100, s.position))}%`)
    .join(', ');
  let cssValue = '';
  if (params.type === 'linear') {
    cssValue = `linear-gradient(${params.angle}deg, ${stopList})`;
  } else if (params.type === 'radial') {
    cssValue = `radial-gradient(circle, ${stopList})`;
  } else {
    cssValue = `conic-gradient(from ${params.angle}deg, ${stopList})`;
  }
  return {
    cssValue,
    tailwindClass: `bg-[${cssValue.replace(/,\s*/g, ',').replace(/\s+/g, '_')}]`,
  };
}

export function buildNeumorphismSpec(params: {
  baseColor: string;
  size: number;
  blur: number;
  radius: number;
  style: NeuSurfaceStyle;
  lightCorner: NeuLightCorner;
}): {
  backgroundCss: string;
  shadowCss: string;
  lightHex: string;
  darkHex: string;
  textHex: string;
  tailwindClass: string;
} {
  const safeBase = normalizeHexColor(params.baseColor, '#e0e5ec');
  const darkHex = adjustHex(safeBase, -34);
  const lightHex = adjustHex(safeBase, 38);
  const sx = params.lightCorner.includes('left') ? params.size : -params.size;
  const sy = params.lightCorner.includes('top') ? params.size : -params.size;

  const angleMap: Record<NeuLightCorner, number> = {
    'top-left': 145,
    'top-right': 225,
    'bottom-left': 45,
    'bottom-right': 315,
  };
  const deg = angleMap[params.lightCorner];
  const gradStart = adjustHex(safeBase, 14);
  const gradEnd = adjustHex(safeBase, -16);

  const backgroundCss =
    params.style === 'concave'
      ? `linear-gradient(${deg}deg, ${gradEnd}, ${gradStart})`
      : params.style === 'convex'
        ? `linear-gradient(${deg}deg, ${gradStart}, ${gradEnd})`
        : safeBase;

  const shadowCss =
    params.style === 'concave'
      ? `inset ${sx}px ${sy}px ${params.blur}px ${darkHex}, inset ${-sx}px ${-sy}px ${params.blur}px ${lightHex}`
      : `${sx}px ${sy}px ${params.blur}px ${darkHex}, ${-sx}px ${-sy}px ${params.blur}px ${lightHex}`;

  const twShadow = `${sx}px_${sy}px_${params.blur}px_${darkHex},${-sx}px_${-sy}px_${params.blur}px_${lightHex}`;
  return {
    backgroundCss,
    shadowCss,
    lightHex,
    darkHex,
    textHex: getContrastingTextColor(safeBase),
    tailwindClass: `bg-[${safeBase}] rounded-[${params.radius}px] shadow-[${params.style === 'concave' ? `inset_${twShadow.replace(',', ',inset_')}` : twShadow}]`,
  };
}

export function buildButtonTailwind(params: {
  variant: ButtonVariant;
  paddingX: number;
  paddingY: number;
  borderRadius: number;
  color: string;
  textColor: string;
  fontSize: number;
}): string {
  const safeColor = normalizeHexColor(params.color, '#4f46e5');
  const darker = adjustHex(safeColor, -45);
  const safeText = normalizeHexColor(params.textColor, '#ffffff');
  const common = `px-[${params.paddingX}px] py-[${params.paddingY}px] rounded-[${params.borderRadius}px] text-[${params.fontSize}px] font-bold cursor-pointer transition-all duration-200 hover:-translate-y-0.5`;

  if (params.variant === 'outline') {
    return `${common} bg-transparent text-[${safeColor}] border-2 border-[${safeColor}] hover:bg-[${safeColor}]/10`;
  }
  if (params.variant === 'ghost') {
    return `${common} bg-[${safeColor}]/15 text-[${safeColor}] border-none hover:bg-[${safeColor}]/25`;
  }
  if (params.variant === 'gradient') {
    return `${common} bg-gradient-to-br from-[${safeColor}] to-[${darker}] text-[${safeText}] border-none hover:brightness-110`;
  }
  return `${common} bg-[${safeColor}] text-[${safeText}] border-none hover:brightness-110`;
}

export function generateBlobSvgPath(
  numPoints: number,
  seed: number,
  wobbleAmplitude = 0.25
): string {
  const cx = 100;
  const cy = 100;
  const baseR = 58;
  const amp = Math.max(0.05, Math.min(0.6, wobbleAmplitude));

  const pts = Array.from({ length: numPoints }, (_, i) => {
    const angle = (i / numPoints) * Math.PI * 2 - Math.PI / 2;
    const noise =
      1 -
      amp * 0.4 +
      amp * Math.sin(seed * 2.7 + i * 1.93) +
      amp * 0.45 * Math.cos(seed * 1.3 + i * 3.7);
    const r = baseR * Math.max(0.45, Math.min(1.35, noise));
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  });

  const n = pts.length;
  const path = pts
    .map((p, i) => {
      const next = pts[(i + 1) % n];
      const prev = pts[(i - 1 + n) % n];
      const nextNext = pts[(i + 2) % n];
      const cp1x = p.x + (next.x - prev.x) * 0.2;
      const cp1y = p.y + (next.y - prev.y) * 0.2;
      const cp2x = next.x - (nextNext.x - p.x) * 0.2;
      const cp2y = next.y - (nextNext.y - p.y) * 0.2;
      return `C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${next.x.toFixed(1)},${next.y.toFixed(1)}`;
    })
    .join(' ');

  return `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)} ${path} Z`;
}

export function generateWaveLayerPath(params: {
  height: number;
  frequency: number;
  phaseShift?: number;
  flipVertical?: boolean;
  style?: 'smooth' | 'sharp';
}): string {
  const W = 1440;
  const H = 320;
  const phase = params.phaseShift ?? 0;
  const baseY = params.flipVertical ? Math.max(20, params.height) : H - Math.max(20, params.height);
  const dir = params.flipVertical ? 1 : -1;
  const segs = Math.max(2, params.frequency) * 2;
  const sw = W / segs;

  let d = `M0,${baseY}`;
  for (let i = 0; i < segs; i++) {
    const amp = params.height * 0.36;
    const sign = (i + phase) % 2 === 0 ? 1 : -1;
    const xEnd = ((i + 1) * sw).toFixed(1);
    if (params.style === 'sharp') {
      const peakX = (i * sw + sw * 0.5).toFixed(1);
      const peakY = (baseY + dir * sign * amp).toFixed(1);
      d += ` L${peakX},${peakY} L${xEnd},${baseY.toFixed(1)}`;
    } else {
      const y1 = baseY + dir * sign * amp;
      const y2 = baseY - dir * sign * amp * 0.6;
      d += ` C${(i * sw + sw * 0.33).toFixed(1)},${y1.toFixed(1)} ${(i * sw + sw * 0.67).toFixed(1)},${y2.toFixed(1)} ${xEnd},${baseY.toFixed(1)}`;
    }
  }

  return params.flipVertical ? `${d} L${W},0 L0,0 Z` : `${d} L${W},${H} L0,${H} Z`;
}
