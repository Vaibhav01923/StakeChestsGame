/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      screens: {
        desktop: "1200px",
        laptop: "1024px",
        popL: "800px",
        popS: "400px",
        mobL: "425px",
        mobM: "375px",
        mobS: "320px",
      },
    },
  },
  plugins: [],
};
