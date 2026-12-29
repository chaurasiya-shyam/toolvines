import { describe, expect, it } from 'vitest';
import { flattenJson, unflattenJson } from './flatten';
import { generatePrisma } from './prisma';
import { jsonToYaml, yamlToJson } from './yaml';

const sample = {
  user: { name: 'Asha', tags: ['a', 'b'], orders: [{ id: 1 }, { id: 2, items: ['x'] }] },
  empty: {},
  none: [],
};

describe('flatten and unflatten', () => {
  it('restores arrays and empty containers', () => {
    const flat = flattenJson(JSON.stringify(sample));
    if (!flat.ok) throw new Error(flat.error);
    const back = unflattenJson(flat.output);
    if (!back.ok) throw new Error(back.error);
    expect(JSON.parse(back.output)).toEqual(sample);
  });
});

describe('jsonToYaml', () => {
  it('quotes strings that YAML would read as another type', () => {
    const res = jsonToYaml('{"zip":"01","flag":"yes","none":"null","date":"2026-01-02","empty":"","n":1,"list":[],"map":{}}');
    if (!res.ok) throw new Error(res.error);
    expect(res.output.split('\n')).toEqual([
      'zip: "01"', 'flag: "yes"', 'none: "null"', 'date: "2026-01-02"', 'empty: ""', 'n: 1', 'list: []', 'map: {}',
    ]);
  });

  it('survives a round trip', () => {
    const data = { zip: '01', user: { name: 'A: B', ok: true }, list: ['1', 2, 'x'] };
    const yaml = jsonToYaml(JSON.stringify(data));
    if (!yaml.ok) throw new Error(yaml.error);
    const json = yamlToJson(yaml.output);
    if (!json.ok) throw new Error(json.error);
    expect(JSON.parse(json.output)).toEqual(data);
  });
});

describe('generatePrisma', () => {
  it('writes both sides of each relation', () => {
    const out = generatePrisma({ id: 7, email: 'a@b.co', address: { city: 'Pune' }, orders: [{ id: 1, total: 9.5 }] }, 'User');
    expect(out).toContain('model User {\n  id Int @id @default(autoincrement())\n  email String @unique\n  address Address?\n  orders Order[]\n}');
    expect(out).toContain('user User @relation(fields: [userId], references: [id])\n  userId Int @unique');
    expect(out).toMatch(/model Order \{[\s\S]*userId Int\n\}/);
  });

  it('never gives a text id an autoincrement default and maps unusual names', () => {
    const out = generatePrisma({ _id: 'abc', 'first-name': 'x' });
    expect(out).toContain('id String @id @map("_id")');
    expect(out).toContain('firstName String @map("first-name")');
  });
});
