/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        canvas: 'var(--color-bg)',
        surface: 'var(--color-surface)',
        'surface-muted': 'var(--color-surface-muted)',
        line: 'var(--color-border)',
        ink: 'var(--color-text-primary)',
        'ink-muted': 'var(--color-text-secondary)',
        mango: {
          green: 'var(--color-brand-primary)',
          'green-mark': '#1DA24C',
          orange: 'var(--color-brand-secondary)',
          'orange-mark': '#EC5A0F',
          yellow: '#FACC15',
          night: '#1F1B24',
        },
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        soft: '0 2px 12px -2px rgba(20, 19, 22, 0.06), 0 1px 3px rgba(20, 19, 22, 0.04)',
        elevated: '0 12px 32px -8px rgba(20, 19, 22, 0.12), 0 2px 6px rgba(20, 19, 22, 0.06)',
        'soft-dark': '0 4px 20px -4px rgba(0, 0, 0, 0.45)',
      },
    },
  },
  plugins: [],
}
