module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}", "./public/index.html"],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: "#000F7A", dark: "#00085A", deep: "#00063D" },
        teal: { DEFAULT: "#2ECFBE", bright: "#40E0D0", dim: "#1AADA0" },
        warm: { 50: "#F7F8FA", 100: "#F5F5F3", 200: "#EEF0F4" },
        ink: { DEFAULT: "#0D0F1E", muted: "#5A6070", soft: "#BDC3CC" },
      },
      fontFamily: {
        head: ["Poppins", "Open Sans", "sans-serif"],
        body: ["Lato", "Open Sans", "sans-serif"],
        mono: ["Roboto Mono", "monospace"],
      },
      borderRadius: { md: "10px", lg: "18px" },
      boxShadow: {
        sm: "0 2px 8px rgba(0,15,122,0.08)",
        md: "0 6px 24px rgba(0,15,122,0.12)",
        lg: "0 16px 48px rgba(0,15,122,0.16)",
        teal: "0 8px 24px rgba(46,207,190,0.35)",
      },
    },
  },
  plugins: [],
};
