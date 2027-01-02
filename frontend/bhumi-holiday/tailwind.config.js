/** @type {import('tailwindcss').Config} */
const color = (name) => `var(--color-${name})`

// The values are in src/tokens.css. Colours, text sizes, corners and shadows replace Tailwind's own, so a
// class outside the design system (bg-blue-500, rounded-2xl) does nothing instead of adding a new look.
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      paper:    { DEFAULT: color('paper'), 2: color('paper-2'), 3: color('paper-3') },
      ink:      { DEFAULT: color('ink'), 2: color('ink-2') },
      line:     color('line'),
      field:    color('field'),
      link:     color('link'),
      umber:    { DEFAULT: color('umber'), on: color('on-umber'), 'on-2': color('on-umber-2'), line: color('umber-line') },
      action:   { DEFAULT: color('action'), 2: color('action-2'), on: color('on-action') },
      mark:     { DEFAULT: color('mark'), on: color('on-mark') },
      done:     { DEFAULT: color('done'), bg: color('done-bg') },
      wait:     { DEFAULT: color('wait'), bg: color('wait-bg') },
      error:    { DEFAULT: color('error'), bg: color('error-bg') },
      whatsapp: { DEFAULT: color('whatsapp'), 2: color('whatsapp-2'), on: color('on-whatsapp') },
      scrim:    color('scrim'),
    },
    fontFamily: {
      display: 'var(--font-display)',
      sans: 'var(--font-body)',
    },
    fontSize: {
      xs:    ['0.875rem',  '1.3'],
      sm:    ['0.9375rem', '1.45'],
      base:  ['1.0625rem', '1.55'],
      lg:    ['1.1875rem', '1.5'],
      xl:    ['1.375rem',  '1.35'],
      '2xl': ['1.625rem',  '1.2'],
      '3xl': ['2.125rem',  '1.12'],
      '4xl': ['2.75rem',   '1.06'],
      '5xl': ['3.75rem',   '1.02'],
    },
    borderRadius: { none: '0', DEFAULT: 'var(--radius)', full: '9999px' },
    boxShadow: { none: 'none', pop: 'var(--shadow-pop)' },
    extend: {
      maxWidth: { page: '80rem' },
    },
  },
  plugins: [],
}
