/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js}'],
  theme: {
    extend: {
      colors: { amber: { 850: '#643818', 950: '#2D1F1A' } },
      boxShadow: { xs: '0 1px 2px 0 rgb(0 0 0 / 0.05)', '2xs': '0 1px rgb(0 0 0 / 0.05)' },
    },
  },
  plugins: [],
};
