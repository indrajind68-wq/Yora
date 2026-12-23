module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Brand tokens
        gold: {
          DEFAULT: '#D4AF37',
          hi:      '#E6C65C',
          light:   '#F4D03F',
          dark:    '#B8860B',
          muted:   '#8B7312',
        },
        // Semantic
        success: '#22C55E',
        warning: '#F59E0B',
        danger:  '#EF4444',
        info:    '#3B82F6',
        // Brand via CSS vars
        brand: {
          bg:      'var(--bg)',
          'bg-2':  'var(--bg-2)',
          card:    'var(--card)',
          'card-2':'var(--card-2)',
          border:  'var(--border)',
          text:    'var(--text)',
          muted:   'var(--muted)',
        },
        // Legacy aliases (kept for backward compat with existing pages)
        primary: {
          50:  '#fff8e8', 100: '#fff0c4', 200: '#ffe69c',
          300: '#ffd96b', 400: '#fac54d', 500: '#d4af37',
          600: '#b78f2c', 700: '#8f6e24', 800: '#6f531b', 900: '#533f15',
        },
        dark: {
          bg:      '#0F1113',
          card:    '#151719',
          'card-2':'#1A1C1F',
          border:  '#292A2B',
          hover:   'rgba(255,255,255,0.04)',
        },
      },
      fontFamily: {
        heading: ['Manrope', 'system-ui', '-apple-system', 'sans-serif'],
        sans:    ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono:    ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      fontSize: {
        'display-1': ['3.25rem', { lineHeight: '1.1',  fontWeight: '800' }],
        'display-2': ['2.25rem', { lineHeight: '1.15', fontWeight: '700' }],
        'heading-1': ['1.625rem', { lineHeight: '1.2', fontWeight: '700' }],
        'heading-2': ['1.25rem',  { lineHeight: '1.25', fontWeight: '600' }],
        'heading-3': ['1.0625rem', { lineHeight: '1.3', fontWeight: '600' }],
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
      },
      maxWidth: {
        'app': '1280px',
        '8xl': '88rem',
      },
      boxShadow: {
        'card':     '0 1px 3px rgba(0,0,0,0.3), 0 8px 24px rgba(0,0,0,0.15)',
        'card-hover': '0 4px 20px rgba(0,0,0,0.25)',
        'gold-sm':  '0 2px 12px rgba(212,175,55,0.20)',
        'gold':     '0 4px 24px rgba(212,175,55,0.25)',
        'modal':    '0 20px 60px rgba(0,0,0,0.5)',
      },
      borderRadius: {
        'xl':  '0.75rem',
        '2xl': '1rem',
        '3xl': '1.25rem',
        '4xl': '1.5rem',
      },
      backgroundImage: {
        'gold-gradient':  'linear-gradient(135deg, #D4AF37, #B8860B)',
        'gold-gradient-h':'linear-gradient(90deg, #E6C65C, #D4AF37, #B8860B)',
        'dark-gradient':  'linear-gradient(135deg, #151719, #0F1113)',
        'card-gradient':  'linear-gradient(145deg, #1A1C1F, #151719)',
      },
      animation: {
        'fade-in':   'fadeIn 0.3s ease both',
        'fade-up':   'fadeUp 0.4s cubic-bezier(0.2,0.9,0.3,1) both',
        'scale-in':  'scaleIn 0.25s cubic-bezier(0.2,0.9,0.3,1) both',
        'shimmer':   'shimmer 1.5s infinite',
        'spin-slow': 'spin 2s linear infinite',
        'slide-down':'slideDown 0.2s ease both',
      },
      keyframes: {
        fadeIn:    { from: { opacity: '0' }, to: { opacity: '1' } },
        fadeUp:    { from: { opacity: '0', transform: 'translateY(16px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        scaleIn:   { from: { opacity: '0', transform: 'scale(0.94)' }, to: { opacity: '1', transform: 'scale(1)' } },
        shimmer:   { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
        slideDown: { from: { opacity: '0', transform: 'translateY(-8px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
      },
      transitionDuration: {
        '150': '150ms',
        '200': '200ms',
        '250': '250ms',
        '400': '400ms',
      },
    },
  },
  plugins: [],
};
