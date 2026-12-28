export default [
  {
    ignores: [
      "android/**",
      "dist/**",
      "public/**",
      "node_modules/**",
      "test-results/**",
      "playwright-report/**",
    ],
  },
  {
    files: ["**/*.{js,mjs,jsx}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      "no-unreachable": "error",
      "no-constant-binary-expression": "error",
      "no-dupe-keys": "error",
      "no-redeclare": "error",
      "no-unsafe-finally": "error",
      "no-cond-assign": "error",
      "no-duplicate-case": "error",
      "no-func-assign": "error",
      "valid-typeof": "error",
    },
  },
];
