/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
    presets: [require("nativewind/preset")],
    theme: {
        extend: {
            colors: {
                metallic: {
                    black: "#1A1A1A",
                    dark: "#2D2D2D",
                },
                silver: {
                    light: "#E0E0E0",
                    DEFAULT: "#C0C0C0",
                },
                gold: {
                    light: "#F9DF9F",
                    DEFAULT: "#D4AF37",
                }
            }
        },
    },
    plugins: [],
}
