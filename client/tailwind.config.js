/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#1B2333', soft: '#2A3550', mute: '#5B6578' },
        paper: { DEFAULT: '#F3F5F7', card: '#FFFFFF', line: '#D9DEE6' },
        ballpoint: { DEFAULT: '#2457C5', dark: '#1B44A0', tint: '#E6EDFA' },
        pass: { DEFAULT: '#1F7A4D', tint: '#E3F3EA' },
        fail: { DEFAULT: '#B3261E', tint: '#FBE7E5' },
        amber: { DEFAULT: '#9A5B00', tint: '#FBF0DC' },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        serif: ['"Source Serif 4"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
