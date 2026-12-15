import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { taggi: { DEFAULT: '#F9C80E', dark: '#D9AB00' } },
    },
  },
  plugins: [],
};
export default config;
