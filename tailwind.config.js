/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'clinical-blue': '#0066CC',
        'radioprotection-green': '#16A34A',
        'alert-orange': '#F59E0B',
        'critical-red': '#DC2626',
        'bone-white': '#F5F5F0',
        'enamel': '#FAFAFA',
        'dentin': '#E8DCC8',
        'soft-tissue': '#C97B7B',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
};
