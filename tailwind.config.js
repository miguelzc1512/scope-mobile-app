/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
    presets: [require("nativewind/preset")],
    darkMode: "class",
    theme: {
        extend: {
            colors: {
                background: "var(--background)",
                surface: {
                    DEFAULT: "var(--surface)",
                    hover: "var(--surface-hover)",
                },
                text: {
                    primary: "var(--text-primary)",
                    secondary: "var(--text-secondary)",
                    muted: "var(--text-muted)",
                },
                border: "var(--border)",
                accent: {
                    DEFAULT: "var(--accent)",
                    foreground: "var(--accent-foreground)",
                },
                metallic: {
                    black: "var(--metallic-black)",
                    dark: "var(--metallic-dark)",
                },
                nav: {
                    bg: "var(--nav-bg)",
                    border: "var(--nav-border)",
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
