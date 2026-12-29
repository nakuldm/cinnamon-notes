/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Inter"',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
        display: [
          '"Inter"',
          '-apple-system',
          'BlinkMacSystemFont',
          'sans-serif',
        ],
        mono: ['"JetBrains Mono"', '"SF Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        canvas: {
          DEFAULT: '#FAF7F2',
          dark: '#18110D',
        },
        sidebar: {
          DEFAULT: '#F2ECE4',
          dark: '#1E1510',
        },
        surface: {
          DEFAULT: '#FFFDF9',
          dark: '#241914',
        },
        subtle: {
          DEFAULT: '#EAE0D5',
          dark: '#2E2019',
        },
        codeblock: {
          DEFAULT: '#211611',
        },
        cinnamon: {
          50: '#FBF3EE',
          100: '#F5E2D6',
          200: '#EAC2AA',
          300: '#DC9B76',
          400: '#CC7446',
          500: '#B55225',
          600: '#9A431C',
          700: '#7C3515',
        },
        neutral: {
          50: '#FAF7F2',
          100: '#F2ECE4',
          200: '#E5DBD0',
          300: '#D4C6B6',
          400: '#A49383',
          500: '#7D6C5D',
          600: '#5E4F42',
          700: '#42352C',
          800: '#33261E',
          900: '#211611',
          950: '#150E0B',
        },
      },
      boxShadow: {
        soft: '0 1px 3px rgba(33, 22, 17, 0.05), 0 1px 2px rgba(33, 22, 17, 0.03)',
        card: '0 4px 20px rgba(33, 22, 17, 0.05), 0 1px 3px rgba(33, 22, 17, 0.03)',
        popover: '0 12px 36px rgba(33, 22, 17, 0.12), 0 2px 8px rgba(33, 22, 17, 0.05)',
      },
    },
  },
  plugins: [],
};
