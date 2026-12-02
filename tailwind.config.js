/** @type {import('tailwindcss').Config} */
export default {
  /* Hover styles only where a real pointer exists — taps on phones don't leave them stuck. */
  future: { hoverOnlyWhenSupported: true },
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}', '!./src/**/*.test.ts'],
  theme: {
    extend: {
      /* Every colour is a CSS variable (see index.css) so the dark theme is just another set of values. */
      colors: {
        canvas: 'rgb(var(--canvas) / <alpha-value>)',
        panel: 'rgb(var(--panel) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        field: 'rgb(var(--field) / <alpha-value>)',
        subtle: 'rgb(var(--subtle) / <alpha-value>)',
        track: 'rgb(var(--track) / <alpha-value>)',
        line: {
          DEFAULT: 'rgb(var(--line) / <alpha-value>)',
          soft: 'rgb(var(--line-soft) / <alpha-value>)',
          strong: 'rgb(var(--line-strong) / <alpha-value>)',
          hover: 'rgb(var(--line-hover) / <alpha-value>)',
        },
        ink: {
          DEFAULT: 'rgb(var(--ink) / <alpha-value>)',
          muted: 'rgb(var(--ink-muted) / <alpha-value>)',
          faint: 'rgb(var(--ink-faint) / <alpha-value>)',
          ghost: 'rgb(var(--ink-ghost) / <alpha-value>)',
        },
        night: {
          DEFAULT: 'rgb(var(--night) / <alpha-value>)',
          soft: 'rgb(var(--night-soft) / <alpha-value>)',
          hover: 'rgb(var(--night-hover) / <alpha-value>)',
        },
        warn: 'rgb(var(--warn) / <alpha-value>)',
        money: {
          in: 'rgb(var(--in) / <alpha-value>)',
          'in-bright': 'rgb(var(--in-bright) / <alpha-value>)',
          'in-soft': 'rgb(var(--in-soft) / <alpha-value>)',
          'in-line': 'rgb(var(--in-line) / <alpha-value>)',
          out: 'rgb(var(--out) / <alpha-value>)',
          'out-soft': 'rgb(var(--out-soft) / <alpha-value>)',
          'out-line': 'rgb(var(--out-line) / <alpha-value>)',
          invest: 'rgb(var(--invest) / <alpha-value>)',
          'invest-soft': 'rgb(var(--invest-soft) / <alpha-value>)',
          'invest-line': 'rgb(var(--invest-line) / <alpha-value>)',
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
        /* 'backwards', not 'both': a forwards fill keeps the element promoted after it ends. */
        'fade-up': 'fadeUp .2s cubic-bezier(0.23, 1, 0.32, 1) backwards',
      },
    },
  },
  plugins: [],
}
