import nextCoreWebVitals from 'eslint-config-next/core-web-vitals'
import nextTypeScript from 'eslint-config-next/typescript'

const eslintConfig = [
  {
    ignores: [
      'claude-seo/**',
      'coverage/**',
      'test-results/**',
      '.next/**',
      'out/**',
      '.aws-build-parked/**',
      'infra/cdk.out/**',
      'infra/node_modules/**',
      'infra/generated/**',
      'services/api/dist/**',
      'node_modules/**',
      'dist/**',
      'integrations/**/dist/**',
      'public/**',
      'apps/mobile/**'
    ]
  },
  ...nextCoreWebVitals,
  ...nextTypeScript,
  {
    linterOptions: {
      reportUnusedDisableDirectives: 'off'
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/no-require-imports': 'off',
      'prefer-const': 'off',
      '@next/next/no-img-element': 'off',
      'react-hooks/exhaustive-deps': 'off'
    }
  }
]

export default eslintConfig
