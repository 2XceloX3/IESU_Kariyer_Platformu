/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  safelist: [
    { pattern: /(bg|text|border)-(emerald|red|amber|blue|indigo|purple|slate|gray)-(50|100|200|500|600|700|800)/ },
    { pattern: /(bg|text|border)-iesu-(primary|secondary|accent|navy|blue|coral|darkRed)/ }
  ],
  theme: {
    extend: {
      colors: {
        iesu: {
          primary: '#990000', // Esenyurt Dark Red
          secondary: '#D32F2F', // Esenyurt Red
          accent: '#FF6F61', // Nar Çiçeği (Coral)
          blue: '#243f6e', // Kept for contrast in dark sections
          navy: '#1e3a5f', // Kurumsal Lacivert
          red: '#D32F2F',
          darkRed: '#B71C1C',
          coral: '#FF6F61',
          lightCoral: '#FF8A80',
          soft: '#FFF5F5',
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Outfit', 'sans-serif'],
        serif: ['"Playfair Display"', 'Times New Roman', 'serif'],
      },
      transitionTimingFunction: {
        'emil-out': 'cubic-bezier(0.23, 1, 0.32, 1)',
        'emil-in-out': 'cubic-bezier(0.77, 0, 0.175, 1)',
        'emil-drawer': 'cubic-bezier(0.32, 0.72, 0, 1)',
      },
      animation: {
        'fade-in': 'fadeIn 200ms cubic-bezier(0.23, 1, 0.32, 1) both',
        'fade-in-up': 'fadeInUp 220ms cubic-bezier(0.23, 1, 0.32, 1) both',
        'fade-in-down': 'fadeInDown 200ms cubic-bezier(0.23, 1, 0.32, 1) both',
        'slide-in-right': 'slideInRight 260ms cubic-bezier(0.32, 0.72, 0, 1) both',
        'popover-in': 'popoverIn 180ms cubic-bezier(0.23, 1, 0.32, 1) both',
        'modal-in': 'modalIn 240ms cubic-bezier(0.23, 1, 0.32, 1) both',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
        'spin-slow': 'spin 8s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeInDown: {
          '0%': { opacity: '0', transform: 'translateY(-8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          '0%': { transform: 'translateX(100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        popoverIn: {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        modalIn: {
          '0%': { opacity: '0', transform: 'scale(0.96) translateY(6px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        }
      }
    },
  },
  plugins: [],
}
