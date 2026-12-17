import { describe, expect, it } from 'vitest';
import {
  buildBoxShadowCss,
  buildButtonTailwind,
  buildGradientCode,
  buildNeumorphismSpec,
  generateBlobSvgPath,
  generateWaveLayerPath,
  normalizeHexColor,
} from './css-ui-generators';

describe('css-ui-generators', () => {
  it('normalizes 3-digit hex, valid hex, and rejects malformed fragments safely', () => {
    expect(normalizeHexColor('#f0a')).toBe('#ff00aa');
    expect(normalizeHexColor('4f46e5')).toBe('#4f46e5');
    expect(normalizeHexColor('#4f', '#ffffff')).toBe('#ffffff');
  });

  it('generates multi-layer box-shadow CSS and comma-joined Tailwind arbitrary class', () => {
    const res = buildBoxShadowCss([
      { id: '1', x: 0, y: 4, blur: 12, spread: 0, color: '#000000', opacity: 0.1, inset: false },
      { id: '2', x: 0, y: 12, blur: 28, spread: -4, color: '#4f46e5', opacity: 0.2, inset: true },
    ]);
    expect(res.cssValue).toContain('rgba(0, 0, 0, 0.1), inset 0px 12px 28px -4px rgba(79, 70, 229, 0.2)');
    expect(res.tailwindClass).toMatch(/^shadow-\[.*,inset_.*\]$/);
  });

  it('builds outline/ghost/gradient button Tailwind classes properly without solid override', () => {
    const outline = buildButtonTailwind({
      variant: 'outline',
      paddingX: 20,
      paddingY: 10,
      borderRadius: 8,
      color: '#4f46e5',
      textColor: '#ffffff',
      fontSize: 14,
    });
    expect(outline).toContain('bg-transparent');
    expect(outline).toContain('border-[#4f46e5]');
    expect(outline).not.toContain('text-white');

    const ghost = buildButtonTailwind({
      variant: 'ghost',
      paddingX: 16,
      paddingY: 8,
      borderRadius: 8,
      color: '#ec4899',
      textColor: '#ffffff',
      fontSize: 14,
    });
    expect(ghost).toContain('bg-[#ec4899]/15');
  });

  it('generates directional neumorphism, multi-stop gradients, SVG blobs, and flipped waves', () => {
    const neu = buildNeumorphismSpec({
      baseColor: '#e0e5ec',
      size: 16,
      blur: 32,
      radius: 20,
      style: 'concave',
      lightCorner: 'top-left',
    });
    expect(neu.backgroundCss).toContain('linear-gradient(145deg');
    expect(neu.shadowCss).toContain('inset');

    const grad = buildGradientCode({
      type: 'linear',
      angle: 90,
      stops: [
        { id: '1', color: '#4f46e5', position: 0 },
        { id: '2', color: '#ec4899', position: 100 },
      ],
    });
    expect(grad.cssValue).toBe('linear-gradient(90deg, #4f46e5 0%, #ec4899 100%)');
    expect(grad.tailwindClass).not.toContain('rounded-2xl');

    expect(generateBlobSvgPath(8, 12, 0.3)).toMatch(/^M.*Z$/);
    expect(generateWaveLayerPath({ height: 120, frequency: 4, flipVertical: true })).toContain('L1440,0 L0,0 Z');
  });
});
