import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#FBEFE6',
          100: '#F4D9C2',
          200: '#ECC09E',
          300: '#E5A57C',
          400: '#D68553',
          500: '#C65D2E',
          600: '#A14A24',
          700: '#7E3A1B',
          800: '#5A2812',
          900: '#3E1B0C',
        },
        neutral: {
          50: '#F8F3EA',
          100: '#EFE8DA',
          200: '#D9CFBD',
          300: '#B8A98D',
          400: '#8F826D',
          500: '#6F6453',
          600: '#564D40',
          700: '#3E372D',
          800: '#2A251F',
          900: '#1E1A16',
          950: '#141210',
        },
        lang: {
          en: '#1E40AF',
          uk: '#FFD23F',
          pl: '#DC2626',
          de: '#B91C1C',
          fr: '#3B5BDB',
          es: '#F76707',
          it: '#16A34A',
          ru: '#9F1239',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Fraunces', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      keyframes: {
        'fade-in-up': {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in-up': 'fade-in-up 150ms ease-out',
      },
    },
  },
  plugins: [],
} satisfies Config;
