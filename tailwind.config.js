/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F1F0FF',
          100: '#E4E2FF',
          500: '#5B4DFF',
          600: '#5B4DFF',
          700: '#4C3DE8',
          800: '#382BB8',
        },
        pastel: {
          mint: '#E4F8EF',
          coral: '#FFF0E8',
          yellow: '#FFF7D6',
          mauve: '#F4EAFE',
          sky: '#E8F4FF',
          lavender: '#F0EDFF',
        },
        blue: {
          50: '#F1F0FF',
          100: '#E4E2FF',
          200: '#CDC9FF',
          300: '#AAA3FF',
          400: '#8277FF',
          500: '#695BFF',
          600: '#5B4DFF',
          700: '#4C3DE8',
          800: '#382BB8',
          900: '#282075',
        },
        slate: {
          50: '#F8F9FC',
          100: '#F0F1F7',
          200: '#E7E8F0',
          300: '#D5D7E3',
          400: '#9CA2B5',
          500: '#777D93',
          600: '#62677D',
          700: '#41465D',
          800: '#24243D',
          900: '#12122A',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'sans-serif'],
      },
      borderRadius: {
        '3xl': '1.5rem',
      },
      boxShadow: {
        soft: '0 12px 36px rgba(37, 39, 84, 0.06)',
        lift: '0 18px 42px rgba(55, 49, 125, 0.13)',
      },
    },
  },
  plugins: [],
}
