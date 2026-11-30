/** @type {import('tailwindcss').Config} */
export default {
  /* Hover styles only where a real pointer exists — taps on phones don't leave them stuck. */
  future: { hoverOnlyWhenSupported: true },
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#f4f4f1',
        panel: '#fbfbf9',
        line: {
          DEFAULT: '#ecebe5',
          soft: '#f4f3ee',
          strong: '#e2e1da',
        },
        ink: {
          DEFAULT: '#1b1e24',
          muted: '#7c818b',
          faint: '#9297a1',
        },
        night: {
          DEFAULT: '#12161c',
          soft: '#262c36',
        },
        money: {
          in: '#1f9d5f',
          'in-bright': '#25b06b',
          'in-soft': '#e7f5ee',
          'in-line': '#d3ecdf',
          out: '#e0554c',
          'out-soft': '#fceceb',
          'out-line': '#f6d8d5',
          invest: '#4f7ce6',
          'invest-soft': '#eaf0fc',
          'invest-line': '#d6e2f8',
        },
      },
      fontFamily: {
        sans: ['Instrument Sans', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Space Grotesk', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'none' },
        },
      },
      animation: {
        'fade-up': 'fadeUp .2s cubic-bezier(0.23, 1, 0.32, 1) both',
      },
    },
  },
  plugins: [],
}
