/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#f0fdf6',
          100: '#dcfce9',
          200: '#bbf7d4',
          300: '#86efb2',
          400: '#4ade87',
          500: '#16a34a',
          600: '#15803d',
          700: '#166534',
          800: '#14532d',
          900: '#0f3d21',
          950: '#072413',
        },
        sage: {
          50: '#f6f8f6',
          100: '#ebf0ec',
          200: '#d7e1d9',
          300: '#b6c9ba',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 15px -3px rgba(15, 61, 33, 0.06), 0 4px 6px -4px rgba(15, 61, 33, 0.04)',
        card: '0 1px 3px rgba(15, 61, 33, 0.05), 0 8px 24px -12px rgba(15, 61, 33, 0.08)',
      },
    },
  },
  plugins: [],
};
