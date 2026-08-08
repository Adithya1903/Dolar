/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './components/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        bg: '#FAFAF7',
        surface: '#FFFFFF',
        ink: '#0A0A0A',
        muted: '#6B6B6B',
        accent: '#2F6B3E',
        accentSoft: '#E8F1EA',
        positive: '#2F6B3E',
        negative: '#C4322F',
        border: '#E8E6E0',
        gradient1: '#1A4D2E',
        gradient2: '#5C8D5E',
      },
      fontFamily: {
        sans: ['Inter_400Regular'],
        medium: ['Inter_500Medium'],
        semibold: ['Inter_600SemiBold'],
        bold: ['Inter_700Bold'],
      },
    },
  },
  plugins: [],
};
