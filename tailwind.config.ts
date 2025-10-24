import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#faf9f7',
        card: '#ffffff',
        muted: '#7a6f5d',
        primary: {
          DEFAULT: '#d4916e',
          foreground: '#ffffff'
        },
        warning: '#d4916e',
        success: '#8fa878',
        danger: '#c4826e'
      }
    },
  },
  plugins: [],
}
export default config
