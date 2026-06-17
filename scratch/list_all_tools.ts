import * as toolsModule from '../lib/catalog/tools';

const allTools: any[] = [];

// Iterate over all keys exported from lib/catalog/tools
for (const [key, value] of Object.entries(toolsModule)) {
  if (Array.isArray(value)) {
    allTools.push(...value);
  }
}

// Map to key fields (id, name, description, category)
const toolsList = allTools.map(t => ({
  id: t.id,
  name: t.name,
  description: t.description,
  category: t.category,
}));

console.log(JSON.stringify(toolsList, null, 2));
