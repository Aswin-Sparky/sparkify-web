/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        spotify: {
          base: "#000000",
          panel: "#121212",
          elevated: "#242424",
          card: "#181818",
          cardHover: "#282828",
          highlight: "#1a1a1a",
          subdued: "#b3b3b3",
          muted: "#6a6a6a",
          border: "#282828",
          green: {
            DEFAULT: "#1ed760",
            hover: "#3be477",
            active: "#169c46",
          },
        },
      },
      fontFamily: {
        sans: [
          '"CircularSp"',
          '"DM Sans"',
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "Roboto",
          '"Helvetica Neue"',
          "sans-serif",
        ],
      },
      borderRadius: {
        panel: "8px",
        card: "6px",
      },
      gridTemplateRows: {
        layout: "64px 1fr 72px",
      },
    },
  },
  plugins: [],
};
