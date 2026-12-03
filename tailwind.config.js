/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: 'rgb(var(--editorial-ink-rgb, 10 10 10) / <alpha-value>)',
          2: 'rgb(var(--editorial-ink-2-rgb, 45 45 45) / <alpha-value>)',
          3: 'rgb(var(--editorial-ink-3-rgb, 81 78 75) / <alpha-value>)',
          4: 'rgb(var(--editorial-ink-4-rgb, 98 94 88) / <alpha-value>)',
        },
        paper: {
          DEFAULT: 'rgb(var(--editorial-paper-rgb, 248 247 244) / <alpha-value>)',
          2: 'rgb(var(--editorial-paper-2-rgb, 240 237 232) / <alpha-value>)',
          3: 'rgb(var(--editorial-paper-3-rgb, 229 224 216) / <alpha-value>)',
        },
        beat: {
          red: 'rgb(var(--editorial-red-rgb, 185 46 9) / <alpha-value>)',
          'red-light': 'rgb(var(--editorial-red-tint-rgb, 255 241 238) / <alpha-value>)',
          green: 'rgb(var(--editorial-green-rgb, 26 107 60) / <alpha-value>)',
          'green-light': 'rgb(var(--editorial-green-tint-rgb, 234 245 239) / <alpha-value>)',
          blue: 'rgb(var(--editorial-blue-rgb, 26 58 138) / <alpha-value>)',
          'blue-light': 'rgb(var(--editorial-blue-tint-rgb, 238 242 251) / <alpha-value>)',
        },
        border: {
          DEFAULT: 'rgb(var(--editorial-border-rgb, 221 217 210) / <alpha-value>)',
          dark: 'rgb(var(--editorial-border-strong-rgb, 200 194 184) / <alpha-value>)',
        },
        midnight: {
          DEFAULT: '#07080B',
          2: '#0D0F14',
          3: '#13161D',
        },
        nebula: {
          purple: '#8B5CF6',
          blue: '#3B82F6',
          cyan: '#22D3EE',
          green: '#34D399',
          amber: '#F59E0B',
        },
      },
      fontFamily: {
        serif: ['Playfair Display', 'Georgia', 'serif'],
        display: ['var(--font-display, "Playfair Display")', 'Georgia', 'serif'],
        sans: ['var(--font-body, "IBM Plex Sans")', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono, "IBM Plex Mono")', 'monospace'],
      },
    },
  },
  plugins: [],
}
