import { singularize, toCamelCase, toPascalCase } from '@/lib/json/naming';

type Row = Record<string, unknown>;

const isRow = (value: unknown): value is Row => typeof value === 'object' && value !== null && !Array.isArray(value);

function scalarType(value: unknown): string {
  if (typeof value === 'boolean') return 'Boolean';
  if (typeof value === 'number') {
    if (!Number.isInteger(value)) return 'Float';
    return Math.abs(value) > 2147483647 ? 'BigInt' : 'Int';
  }
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}(?:T|$)/.test(value)) return 'DateTime';
  return 'String';
}

/** Prisma names must start with a letter and use only letters, digits and underscores. */
function fieldName(key: string): string {
  const cleaned = key.replace(/[^A-Za-z0-9_]+(.)?/g, (_, next: string | undefined) => (next ? next.toUpperCase() : '')).replace(/^_+/, '');
  return /^[A-Za-z]/.test(cleaned) ? cleaned : `field${cleaned}`;
}

/**
 * Builds a Prisma schema from sample JSON. Nested objects become one-to-one relations and
 * arrays of objects become one-to-many relations, with both sides written out as Prisma requires.
 */
export function generatePrisma(data: unknown, rootName = 'RootModel'): string {
  const models: string[] = [];
  const usedNames = new Set<string>();

  const uniqueModelName = (key: string) => {
    const base = toPascalCase(fieldName(key));
    let name = base;
    for (let n = 2; usedNames.has(name); n++) name = `${base}${n}`;
    usedNames.add(name);
    return name;
  };

  function buildModel(row: Row, name: string, parent?: { name: string; idType: string; many: boolean }): void {
    const lines: string[] = [];
    const children: Array<{ row: Row; name: string; many: boolean }> = [];
    const entries = Object.entries(row);
    const idKey = entries.find(([key]) => /^_?id$/i.test(key))?.[0] ?? entries.find(([key]) => /^uuid$/i.test(key))?.[0];
    let idType = 'Int';

    if (idKey === undefined) lines.push('id Int @id @default(autoincrement())');

    for (const [key, value] of entries) {
      const field = fieldName(key);
      const map = field === key ? '' : ` @map("${key.replace(/(["\\])/g, '\\$1')}")`;
      const lower = key.toLowerCase();

      if (key === idKey) {
        idType = typeof value === 'number' ? scalarType(value) : 'String';
        const auto = idType === 'String' ? (/^[0-9a-f-]{36}$/i.test(String(value)) ? ' @default(uuid())' : '') : ' @default(autoincrement())';
        lines.push(`${field} ${idType} @id${auto}${map}`);
      } else if (isRow(value) && Object.keys(value).length > 0) {
        const child = uniqueModelName(key);
        children.push({ row: value, name: child, many: false });
        lines.push(`${field} ${child}?`);
      } else if (Array.isArray(value) && isRow(value[0])) {
        const child = uniqueModelName(singularize(key));
        children.push({ row: Object.assign({}, ...value.filter(isRow)), name: child, many: true });
        lines.push(`${field} ${child}[]`);
      } else if (Array.isArray(value)) {
        lines.push(Array.isArray(value[0]) ? `${field} Json${map}` : `${field} ${value.length ? scalarType(value[0]) : 'String'}[]${map}`);
      } else if (isRow(value)) {
        lines.push(`${field} Json${map}`);
      } else if (value === null || value === undefined) {
        lines.push(`${field} String?${map}`);
      } else {
        const type = scalarType(value);
        let rule = '';
        if (lower === 'email') rule = ' @unique';
        else if (type === 'DateTime' && /^created_?at$/.test(lower)) rule = ' @default(now())';
        else if (type === 'DateTime' && /^updated_?at$/.test(lower)) rule = ' @updatedAt';
        lines.push(`${field} ${type}${rule}${map}`);
      }
    }

    if (parent) {
      const taken = new Set(entries.map(([key]) => fieldName(key)));
      let relation = toCamelCase(parent.name);
      if (taken.has(relation) || taken.has(`${relation}Id`)) relation = `parent${parent.name}`;
      lines.push(`${relation} ${parent.name} @relation(fields: [${relation}Id], references: [id])`);
      lines.push(`${relation}Id ${parent.idType}${parent.many ? '' : ' @unique'}`);
    }

    models.push(`model ${name} {\n${lines.map((line) => `  ${line}`).join('\n')}\n}`);
    const idField = idKey === undefined ? 'id' : fieldName(idKey);
    for (const child of children) {
      const before = models.length;
      buildModel(child.row, child.name, { name, idType, many: child.many });
      if (idField !== 'id') models[before] = models[before].replace('references: [id]', `references: [${idField}]`);
    }
  }

  const sample = Array.isArray(data) ? data[0] : data;
  usedNames.add(rootName);
  buildModel(isRow(sample) ? sample : { value: sample ?? null }, rootName);
  return models.join('\n\n');
}
