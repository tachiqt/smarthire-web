import type { Config } from 'tailwindcss';

const config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
    '*.{js,ts,jsx,tsx,mdx}'
  ],
  prefix: '',
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: '0.75rem',
        sm: '1rem',
        md: '1.25rem',
        lg: '1.5rem'
      },
      // Use nearly full viewport width (no tight centered max-width)
      screens: {
        sm: '100%',
        md: '100%',
        lg: '100%',
        xl: '100%',
        '2xl': '100%'
      }
    },
    extend: {
      screens: {
        xs: '480px', // Extra small screens (custom)
        sm: '640px', // Small devices (phones)
        md: '768px', // Medium devices (tablets)
        lg: '1024px', // Large devices (laptops)
        xl: '1280px', // Extra large (desktops)
        '2xl': '1536px' // Very large screens
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'Source Sans 3', 'ui-sans-serif', 'system-ui'],
        display: ['var(--font-display)', 'Fraunces', 'ui-serif', 'Georgia'],
        heading: ['var(--font-display)', 'Fraunces', 'ui-serif', 'Georgia']
      },
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))'
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))'
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))'
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))'
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))'
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))'
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))'
        },
        brand: {
          teal: '#0d7377',
          navy: '#0a4d56',
          amber: '#f5a524',
          blue: '#0d7377',
          lightBlue: '#14919b',
          red: '#d32f2f',
          yellow: '#f5a524',
          green: '#0d7377'
        }
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)'
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' }
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' }
        }
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out'
      }
    }
  },
  plugins: [require('tailwindcss-animate')],
  safelist: [
    'bg-blue-600',
    'bg-blue-50',
    'text-blue-700',
    'border-blue-100',
    'bg-violet-600',
    'bg-violet-50',
    'text-violet-700',
    'border-violet-100',
    'bg-orange-500',
    'bg-orange-50',
    'text-orange-700',
    'border-orange-100',
    'bg-indigo-600',
    'bg-indigo-50',
    'text-indigo-700',
    'border-indigo-100',
    'bg-emerald-600',
    'bg-emerald-50',
    'text-emerald-700',
    'border-emerald-100',
    'bg-teal-600',
    'bg-teal-50',
    'text-teal-700',
    'border-teal-100',
    'bg-primary/5',
    'border-primary/20'
  ]
} satisfies Config;

export default config;
