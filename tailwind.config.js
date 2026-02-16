/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {colors: {
        'custom-brown': '#5c4033', 
      }, backgroundImage: {
        // Replace the old URL with this new one for the lighter texture
        'parchment': "url('https://www.transparenttextures.com/patterns/beige-paper.png')",
      },},
  },
  plugins: [],
}

