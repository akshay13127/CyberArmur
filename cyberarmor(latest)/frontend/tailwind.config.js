/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg:       '#0a0d14',
        bg2:      '#0f1420',
        bg3:      '#141926',
        bg4:      '#1a2030',
        border:   '#1e2a3a',
        border2:  '#263345',
        accent:   '#00d4ff',
        accent2:  '#0088cc',
        success:  '#00ff88',
        danger:   '#ff4455',
        warning:  '#ffaa00',
        purple:   '#a855f7',
        muted:    '#64748b',
      },
      fontFamily: {
        mono: ["'IBM Plex Mono'", 'monospace'],
        sans: ["'Space Grotesk'", 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in':    'fadeIn 0.3s ease-in-out',
        'slide-up':   'slideUp 0.3s ease-out',
      },
      keyframes: {
        fadeIn:  { '0%': { opacity: 0 }, '100%': { opacity: 1 } },
        slideUp: { '0%': { transform: 'translateY(8px)', opacity: 0 }, '100%': { transform: 'translateY(0)', opacity: 1 } },
      },
    },
  },
  plugins: [],
}
