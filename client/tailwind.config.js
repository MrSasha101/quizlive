/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Manrope', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: '#1b1530',
        brand: {
          50: '#f3f0ff',
          100: '#e7e1ff',
          200: '#cfc3ff',
          400: '#8f73ff',
          500: '#6d4dfa',
          600: '#5a36e8',
          700: '#4826c2',
          900: '#2a1675',
        },
      },
      keyframes: {
        pop: { '0%': { transform: 'scale(.85)', opacity: 0 }, '100%': { transform: 'scale(1)', opacity: 1 } },
        rise: { '0%': { transform: 'translateY(12px)', opacity: 0 }, '100%': { transform: 'translateY(0)', opacity: 1 } },
      },
      animation: {
        pop: 'pop .25s ease-out both',
        rise: 'rise .35s ease-out both',
      },
    },
  },
  plugins: [],
};
