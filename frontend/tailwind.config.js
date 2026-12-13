/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        noir: "#0F0F0F",
        "noir-soft": "#1A1A1A",
        cream: "#FAF9F6",
        "cream-warm": "#F2EFE9",
        leather: "#8B5A2B",
        "leather-dark": "#6B431E",
        gold: "#D4AF37",
        "gold-light": "#E6C767",
      },
      fontFamily: {
        serif: ['"Playfair Display"', "Georgia", "serif"],
        sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        luxury: "0 20px 50px -15px rgba(15, 15, 15, 0.14)",
        gold: "0 10px 30px -10px rgba(212, 175, 55, 0.35)",
      },
    },
  },
  plugins: [],
};
