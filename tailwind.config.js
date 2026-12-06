/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#060D1A',
          900: '#0A1628',
          800: '#112240',
          700: '#1D3557',
        },
        teal: {
          450: '#00A896',
        },
      },
    },
  },
  plugins: [],
};
