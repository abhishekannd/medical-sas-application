/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        pharma: {
          50: '#f0f7f6',
          100: '#d9ece9',
          200: '#b6d9d4',
          300: '#85bfb7',
          400: '#559e96',
          500: '#39817a',
          600: '#2a6661',
          700: '#25524f',
          800: '#214341',
          900: '#0f2233',
          950: '#091521',
        },
        navy: {
          800: '#162d42',
          900: '#0e2030',
          950: '#091521',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(14, 32, 48, 0.06), 0 1px 2px rgba(14, 32, 48, 0.04)',
        'card-hover': '0 10px 25px -5px rgba(14, 32, 48, 0.08), 0 4px 10px -4px rgba(14, 32, 48, 0.04)',
      },
    },
  },
  plugins: [],
}
