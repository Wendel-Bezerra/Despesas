/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Blue Mirage — deep dusty blue used as base
        mirage: {
          DEFAULT: '#16263A',
          950: '#0F1C2B',
          900: '#16263A',
          800: '#1E3047',
          700: '#2A4159',
          600: '#3C5775',
        },
        // Amber Smoke — warm muted amber used as accent
        amber: {
          DEFAULT: '#E0B583',
          200: '#F0CC9A',
          300: '#ECC79A',
          400: '#E0B583',
          500: '#C99B6B',
          600: '#B5814F',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'glow': '0 0 40px -10px rgba(224, 181, 131, 0.25)',
        'glow-strong': '0 0 60px -10px rgba(224, 181, 131, 0.4)',
      },
      transitionTimingFunction: {
        // Emil's stronger easings — built-in CSS curves are too weak
        'out-expo': 'cubic-bezier(0.23, 1, 0.32, 1)',
        'in-out-expo': 'cubic-bezier(0.77, 0, 0.175, 1)',
        'drawer': 'cubic-bezier(0.32, 0.72, 0, 1)',
      },
    },
  },
  plugins: [],
}
