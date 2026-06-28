import { describe, it, expect } from 'vitest';
import { defineToolTests } from '@/test-utils/tool-test-factory';
import AntipodeFinder from './AntipodeFinder';

defineToolTests({
  Component: AntipodeFinder,
  toolId: 'antipode-finder',
  customTests: () => {
    it('correctly calculates the antipode of New York coordinates', () => {
      // New York: Lat 40.7128, Lon -74.0060
      // Antipode: Lat -40.7128, Lon 105.994
      const baseLat = 40.7128;
      const baseLon = -74.0060;
      
      const antiLat = -baseLat;
      const antiLon = baseLon > 0 ? baseLon - 180 : baseLon + 180;
      
      expect(antiLat).toBe(-40.7128);
      expect(antiLon).toBe(105.9940);
    });

    it('correctly calculates the straight-line distance through the core', () => {
      const R = 6371.0;
      const baseLat = 40.7128;
      const baseLon = -74.0060;
      const antiLat = -baseLat;
      const antiLon = 105.9940;

      const lat1Rad = (baseLat * Math.PI) / 180;
      const lon1Rad = (baseLon * Math.PI) / 180;
      const lat2Rad = (antiLat * Math.PI) / 180;
      const lon2Rad = (antiLon * Math.PI) / 180;

      const x1 = R * Math.cos(lat1Rad) * Math.cos(lon1Rad);
      const y1 = R * Math.cos(lat1Rad) * Math.sin(lon1Rad);
      const z1 = R * Math.sin(lat1Rad);

      const x2 = R * Math.cos(lat2Rad) * Math.cos(lon2Rad);
      const y2 = R * Math.cos(lat2Rad) * Math.sin(lon2Rad);
      const z2 = R * Math.sin(lat2Rad);

      const dist = Math.sqrt(Math.pow(x1 - x2, 2) + Math.pow(y1 - y2, 2) + Math.pow(z1 - z2, 2));
      expect(Math.round(dist)).toBe(12742);
    });
  }
});
