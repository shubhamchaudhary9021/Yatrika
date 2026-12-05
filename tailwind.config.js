/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FAF7F2',
        sand: '#EFE7DA',
        navy: { DEFAULT: '#0B1F3A', 700: '#14304F' },
        brand: { DEFAULT: '#0E8F7E', dark: '#0A6F62', light: '#D8F0EC' },
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
