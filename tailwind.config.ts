import type { Config } from 'tailwindcss';

export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      fontFamily: {
        maru: ['ZenMaruGothic-Bold'],
      },
      colors: {
        cream: { DEFAULT: '#FFF8F0', dark: '#FFF0E0' },
        'pastel-pink': { DEFAULT: '#FF8FAB', dark: '#E67A96' },
        'pastel-sky': { DEFAULT: '#7EC8E3', dark: '#6AB4CF' },
        mint: { DEFAULT: '#8DD7B0', dark: '#78C29B' },
        lavender: { DEFAULT: '#C4B4E0', dark: '#B0A0CC' },
        cocoa: { DEFAULT: '#8B6F5E', light: '#A68B7B' },
      },
    },
  },
  plugins: [],
} satisfies Config;
