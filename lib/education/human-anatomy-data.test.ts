import { describe, expect, it } from 'vitest';
import {
  ANATOMY_STRUCTURES,
  ANATOMY_SYSTEMS,
  REEL_STORYLINES,
  filterAnatomyStructures,
} from './human-anatomy-data';

describe('human-anatomy-data completeness', () => {
  it('covers all 6 anatomical systems with unique IDs, locations, and facts', () => {
    const systemsWithOrgans = new Set(ANATOMY_STRUCTURES.map((s) => s.system));
    ANATOMY_SYSTEMS.forEach((sys) => {
      expect(systemsWithOrgans.has(sys.key)).toBe(true);
    });

    const ids = new Set(ANATOMY_STRUCTURES.map((s) => s.id));
    expect(ids.size).toBe(ANATOMY_STRUCTURES.length);
    ANATOMY_STRUCTURES.forEach((s) => {
      expect(s.facts.length).toBeGreaterThanOrEqual(2);
      expect(s.location.length).toBeGreaterThan(5);
    });
  });

  it('references valid systems/structures inside reel scenes and filters accurately', () => {
    const ids = new Set(ANATOMY_STRUCTURES.map((s) => s.id));
    const systems = new Set(ANATOMY_SYSTEMS.map((s) => s.key));
    REEL_STORYLINES.forEach((scene) => {
      expect(systems.has(scene.systemKey)).toBe(true);
      if (scene.targetStructureId) {
        expect(ids.has(scene.targetStructureId)).toBe(true);
      }
    });

    expect(filterAnatomyStructures('alveoli').some((s) => s.id === 'lungs')).toBe(true);
    expect(filterAnatomyStructures('').length).toBe(ANATOMY_STRUCTURES.length);
    expect(filterAnatomyStructures('nonexistent-xyz')).toHaveLength(0);
  });
});
