/**
 * Syntax highlighting modes. Ace requests a missing mode from the site at runtime,
 * which 404s here, so only names listed below may be used. Each one loads when needed.
 * 'text' is built into Ace.
 */
export const ACE_MODE_LOADERS = {
  json: () => import('ace-builds/src-noconflict/mode-json'),
  javascript: () => import('ace-builds/src-noconflict/mode-javascript'),
  typescript: () => import('ace-builds/src-noconflict/mode-typescript'),
  python: () => import('ace-builds/src-noconflict/mode-python'),
  yaml: () => import('ace-builds/src-noconflict/mode-yaml'),
  xml: () => import('ace-builds/src-noconflict/mode-xml'),
  csharp: () => import('ace-builds/src-noconflict/mode-csharp'),
  golang: () => import('ace-builds/src-noconflict/mode-golang'),
  graphqlschema: () => import('ace-builds/src-noconflict/mode-graphqlschema'),
  java: () => import('ace-builds/src-noconflict/mode-java'),
  rust: () => import('ace-builds/src-noconflict/mode-rust'),
} as const;

export type AceMode = keyof typeof ACE_MODE_LOADERS | 'text';
