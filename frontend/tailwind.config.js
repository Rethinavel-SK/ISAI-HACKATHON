/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#080D19',
          900: '#101827',
          850: '#131F31',
          800: '#1A273B',
          700: '#24354F',
        },
        cyan: {
          400: '#28D7E5',
          500: '#1BC2D0',
        },
        teal: {
          400: '#2DD4BF',
          500: '#14B8A6',
        },
        status: {
          success: '#22C55E',
          warning: '#F59E0B',
          critical: '#EF4444',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Manrope', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
    },
  },
  plugins: [],
}
