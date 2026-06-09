/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'laser-red': '#ff3b30',
        'laser-green': '#34c759',
        'laser-blue': '#007aff',
        'laser-yellow': '#ffcc00',
        'laser-cyan': '#5ac8fa',
        'laser-magenta': '#ff2d55',
        'panel-bg': '#1a1a2e',
        'panel-border': '#2d2d44',
        'game-bg': '#0f0f1a',
      },
      fontFamily: {
        mono: ['Fira Code', 'monospace'],
      }
    },
  },
  plugins: [],
}
