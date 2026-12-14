/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        saffron: '#E58A24',
        gold: '#C69B42',
        ivory: '#FFF9EF',
        navy: '#111827',
        maroon: '#701C2C',
        charcoal: '#262626',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Devanagari"', '"Noto Sans Gujarati"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
