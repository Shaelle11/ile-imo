export default {
  content: ["./index.html", "./src/**/*.{js, jsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F1EBE0",
        ink: "#1E1B17",
        sage: "#8FA089",
        page: "#FAF7F0",
      },
      fontFamily: {
        serif: ["Georgia", "Times New Roman", "serif"],
        sans: ["Inter", "Segoe UI", "sans-serif"],
      },
    },
  },
}