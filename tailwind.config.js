/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#00803A',
        text: '#000000',
        'text-white': '#FFFFFF',
      },
      fontFamily: {
        sans: ['Overused Grotesk', 'sans-serif'],
      },
      maxWidth: {
        'container': '1600px',
      },
      screens: {
        'mobile': '768px',
      },
    },
  },
  plugins: [],
}
