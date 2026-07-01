/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ledger: {
          paper: '#FAF7EF',      // Warm ivory background
          ink: '#21281F',        // Deep ink green-black text
          teal: '#2F6F5E',       // Deep teal-green primary accent
          brass: '#B8863B',      // Brass/copper secondary accent
          line: '#DAD3BF',       // Muted line color for hairline rules
          red: '#A23B2E',        // Brick-red for overdue/danger states
          spine: '#1F2A24',      // Dark ink-green surface for sidebar
        }
      },
      fontFamily: {
        serif: ['Lora', 'Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      }
    },
  },
  plugins: [],
}
