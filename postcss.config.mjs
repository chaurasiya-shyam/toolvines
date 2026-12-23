/** @type {import('postcss-load-config').Config} */
const config = {
  plugins: {
    '@tailwindcss/postcss': {},
    './scripts/postcss-modern-colors.cjs': {},
  },
}

export default config
