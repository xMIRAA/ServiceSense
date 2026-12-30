/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#FFF5F0',
          100: '#FFF0E7',
          200: '#FFD9C7',
          300: '#FFB899',
          400: '#FF7844',
          500: '#FF510D',
          600: '#CC3B00',
          700: '#AD3200',
          800: '#8F2900',
          900: '#6E2000',
        },
        terracotta: {
          DEFAULT: '#AD421B',
          light: '#D35C2B',
        },
        ink: {
          DEFAULT: '#151515',
          secondary: '#313131',
          muted: '#6B6B6B',
        },
        surface: {
          canvas: '#FAFAFA',
          card: '#FFFFFF',
          warm: '#FDF8F4',
          blush: '#FCEEEB',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(21, 21, 21, 0.05), 0 1px 2px rgba(21, 21, 21, 0.03)',
        soft: '0 10px 28px -8px rgba(21, 21, 21, 0.08), 0 4px 12px -4px rgba(21, 21, 21, 0.04)',
        brand: '0 4px 14px rgba(204, 59, 0, 0.25)',
      },
    },
  },
  plugins: [],
};
