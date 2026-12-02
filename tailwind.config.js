/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
          950: '#052e16',
        },
        sage: {
          50: '#f6f7f4',
          100: '#e9ece3',
          200: '#d4dac9',
          300: '#b7c1a7',
          400: '#99a785',
          500: '#7d8e68',
          600: '#627150',
          700: '#4d593f',
          800: '#3f4834',
          900: '#353d2c',
        },
        earth: {
          50: '#fdfbf7',
          100: '#f9f6ed',
          200: '#f2ecd9',
          300: '#e5d9bd',
          400: '#d3c09c',
          500: '#c1a67d',
          600: '#aa8b64',
          700: '#8e7051',
          800: '#755c45',
          900: '#614d3b',
        },
        terracotta: {
          50: '#fdf4f0',
          100: '#fbe6de',
          200: '#f7cfbe',
          300: '#f1b097',
          400: '#e8896a',
          500: '#dc6542',
          600: '#c64b28',
          700: '#9f391c',
          800: '#84321b',
          900: '#6d2e1b',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
        serif: ['Playfair Display', 'Merriweather', 'serif']
      }
    },
  },
  plugins: [],
}
