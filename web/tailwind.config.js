/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Pretendard', '-apple-system', 'BlinkMacSystemFont', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'Monaco', 'Courier New', 'monospace'],
      },
      colors: {
        // Trading-specific colors
        up: '#00C076',
        down: '#F6465D',
        'trade-neutral': '#848E9C',
        'trade-accent': '#F0B90B',
        // Surface colors for panels
        'surface-1': '#1E2329',
        'surface-2': '#2B3139',
        'surface-3': '#0B0E11',
        // Additional trading colors
        'trade-blue': '#0ECB81',
        'trade-yellow': '#FCD535',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-in-out',
        'slide-in': 'slideIn 0.3s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideIn: {
          '0%': { transform: 'translateY(-10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [require('daisyui')],
  daisyui: {
    themes: [
      {
        arbilight: {
          "primary": "#6366f1",
          "secondary": "#8b5cf6",
          "accent": "#06b6d4",
          "neutral": "#1f2937",
          "base-100": "#ffffff",
          "base-200": "#f9fafb",
          "base-300": "#f3f4f6",
          "info": "#3b82f6",
          "success": "#10b981",
          "warning": "#f59e0b",
          "error": "#ef4444",
        },
        arbidark: {
          "primary": "#F0B90B",
          "secondary": "#FCD535",
          "accent": "#00C076",
          "neutral": "#848E9C",
          "base-100": "#0B0E11",
          "base-200": "#1E2329",
          "base-300": "#2B3139",
          "info": "#1E80FF",
          "success": "#00C076",
          "warning": "#F0B90B",
          "error": "#F6465D",
        },
      },
    ],
    darkTheme: "arbidark",
    base: true,
    styled: true,
    utils: true,
  },
}
