import { describe, expect, it } from 'vitest';
import {
  UNIT_GROUPS,
  calculateFuelEconomyConversion,
  convertLinearOrDomainUnit,
  getDomainInsights,
  getExactFormulaText,
} from './unit-conversions';

describe('unit-conversions engine', () => {
  it('converts SI decimal bytes and IEC binary bytes accurately in data-storage', () => {
    // 1 GiB = 1024^3 B = 1,073,741,824 B = 1.073741824 GB
    const res = convertLinearOrDomainUnit({
      val: 1,
      from: 'gib',
      to: 'gb',
      tab: 'data-storage',
    });
    expect(res).toBeCloseTo(1.073741824, 6);

    // 1000 MB = 1 GB = 8 Gbit
    const gbit = convertLinearOrDomainUnit({
      val: 1,
      from: 'gb',
      to: 'gbit',
      tab: 'data-storage',
    });
    expect(gbit).toBeCloseTo(8, 6);
  });

  it('converts fuel economy inverse formulas cleanly across US MPG, UK MPG, km/L, L/100km, and kWh/100km', () => {
    const l100k = calculateFuelEconomyConversion(35, 'mpg', 'l100k');
    expect(l100k).toBeCloseTo(6.7204, 3);

    const kml = calculateFuelEconomyConversion(6, 'l100k', 'kml');
    expect(kml).toBeCloseTo(16.6667, 3);

    expect(calculateFuelEconomyConversion(0, 'mpg', 'l100k')).toBe(0);
    expect(calculateFuelEconomyConversion(-10, 'mpg', 'kml')).toBe(0);
  });

  it('covers expanded engineering units (density, angle, frequency, torque, power, pressure, volume, area, energy, weight, length)', () => {
    expect(UNIT_GROUPS.density).toHaveProperty('lbin3');
    expect(UNIT_GROUPS.angle).toHaveProperty('arcsec');
    expect(UNIT_GROUPS.frequency).toHaveProperty('rpm');
    expect(UNIT_GROUPS.torque).toHaveProperty('kgfm');
    expect(UNIT_GROUPS.power).toHaveProperty('ps');
    expect(UNIT_GROUPS.pressure).toHaveProperty('mmhg');
    expect(UNIT_GROUPS.volume).toHaveProperty('uk_gal');
    expect(UNIT_GROUPS.area).toHaveProperty('in2');
    expect(UNIT_GROUPS.energy).toHaveProperty('ev');
    expect(UNIT_GROUPS.weight).toHaveProperty('ozt');
    expect(UNIT_GROUPS.length).toHaveProperty('nmi');

    // 60 Hz = 3600 RPM
    expect(
      convertLinearOrDomainUnit({ val: 60, from: 'hz', to: 'rpm', tab: 'frequency' })
    ).toBeCloseTo(3600, 4);

    // 180 deg = pi rad
    expect(
      convertLinearOrDomainUnit({ val: 180, from: 'deg', to: 'rad', tab: 'angle' })
    ).toBeCloseTo(Math.PI, 6);
  });

  it('computes domain insights and live formulas cleanly', () => {
    const formula = getExactFormulaText('fuel-economy', 'mpg', 'l100k', 35, 4);
    expect(formula).toContain('235.214583');

    const freqInsights = getDomainInsights('frequency', 2.4, 'ghz');
    expect(freqInsights[0].title).toContain('Period');
    expect(freqInsights[1].value).toContain('cm');

    const densInsights = getDomainInsights('density', 7.85, 'gcm3');
    expect(densInsights[0].value).toBe('7.8500');
  });
});
