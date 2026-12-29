import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildLightCatalog, buildSearchAliases, buildSearchKeywords, buildShellIndex } from '../lib/catalog/build-index';

/** Writes the small browser copies of the catalogue. Runs before every build. */
const dir = resolve(process.cwd(), 'lib/catalog/generated');
const lines = (items: unknown[]) => `[\n${items.map((item) => JSON.stringify(item)).join(',\n')}\n]\n`;

const light = buildLightCatalog();
writeFileSync(resolve(dir, 'light-tools.json'), lines(light));
writeFileSync(resolve(dir, 'search-keywords.json'), `${JSON.stringify(buildSearchKeywords())}\n`);
writeFileSync(resolve(dir, 'search-aliases.json'), lines(buildSearchAliases()));
writeFileSync(resolve(dir, 'shell.json'), `${JSON.stringify(buildShellIndex(), null, 1)}\n`);
console.log(`Catalogue index written for ${light.length} tools.`);
