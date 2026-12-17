import type { Config } from 'tailwindcss';

export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ground: '#F3F8FC',
        paper: '#FFFFFF',
        ink: '#193044',
        muted: '#485F70',
        line: '#D4E2EA',
        brand: { DEFAULT: '#096A75', dark: '#064D59', soft: '#DDF4F3' },
        ok: { DEFAULT: '#34764D', soft: '#EAF5E8' },
        warn: { DEFAULT: '#96702F', soft: '#FFF5DB' },
        bad: { DEFAULT: '#A85249', soft: '#FCEDEA' },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans Variable"', '"Segoe UI"', 'sans-serif'],
        display: ['"IBM Plex Sans Variable"', '"Segoe UI"', 'sans-serif'],
      },
      fontSize: {
        xs: ['0.875rem', { lineHeight: '1.375rem' }],
        sm: ['0.9375rem', { lineHeight: '1.5rem' }],
      },
    },
  },
  plugins: [],
} satisfies Config;
