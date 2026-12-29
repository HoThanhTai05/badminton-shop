/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: "#0A0F1E",
        "navy-soft": "#131C33",
        "navy-card": "#18233E",
        neon: "#A3E635",
        "neon-dark": "#84CC16",
        sport: "#EF4444",
        "sport-dark": "#DC2626",
      },
      fontFamily: {
        display: ['"Barlow Condensed"', "system-ui", "sans-serif"],
        sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        sport: "0 20px 45px -15px rgba(10, 15, 30, 0.22)",
        neon: "0 10px 30px -10px rgba(163, 230, 53, 0.45)",
      },
    },
  },
  plugins: [],
};
