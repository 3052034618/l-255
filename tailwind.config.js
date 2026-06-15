/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        forest: {
          50: '#f0f9f4',
          100: '#dcf0e4',
          200: '#bbe1cb',
          300: '#8ecca9',
          400: '#5fb085',
          500: '#4CAF78',
          600: '#338d5e',
          700: '#1B6B4A',
          800: '#19563e',
          900: '#164734',
          950: '#0b281d',
        },
        soil: {
          50: '#faf6f2',
          100: '#f2e9dd',
          200: '#e4d0b8',
          300: '#d4b18c',
          400: '#c38f5f',
          500: '#b87946',
          600: '#aa683d',
          700: '#8B5A2B',
          800: '#724b2a',
          900: '#5e3f26',
          950: '#332013',
        },
        alert: {
          orange: '#FF7A45',
          red: '#E53E3E',
          yellow: '#ECC94B',
        },
        slate: {
          850: '#1a2436',
        }
      },
      fontFamily: {
        serif: ['"Noto Serif SC"', 'serif'],
        sans: ['"Noto Sans SC"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      animation: {
        'fade-in-up': 'fadeInUp 0.4s ease-out forwards',
        'pulse-red': 'pulseRed 2s ease-in-out infinite',
        'slide-in-right': 'slideInRight 0.3s ease-out forwards',
        'float': 'float 3s ease-in-out infinite',
        'shake': 'shake 0.5s ease-in-out',
        'breathe': 'breathe 3s ease-in-out infinite',
      },
      keyframes: {
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseRed: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(229, 62, 62, 0.4)' },
          '50%': { boxShadow: '0 0 0 8px rgba(229, 62, 62, 0)' },
        },
        slideInRight: {
          '0%': { transform: 'translateX(100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '10%, 30%, 50%, 70%, 90%': { transform: 'translateX(-2px)' },
          '20%, 40%, 60%, 80%': { transform: 'translateX(2px)' },
        },
        breathe: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
      },
    },
  },
  plugins: [],
};
