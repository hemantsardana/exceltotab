/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Primary orange — matches the tab2pbi theme exactly (--primary: 24 95% 53%
        // ≈ #f97316, Tailwind's orange ramp).
        brand: {
          50: "#fff7ed",
          100: "#ffedd5",
          200: "#fed7aa",
          300: "#fdba74",
          400: "#fb923c",
          500: "#f97316",
          600: "#ea580c",
          700: "#c2410c",
          800: "#9a3412",
          900: "#7c2d12",
        },
        // Pure-neutral grays — matches the tab2pbi theme (0% saturation):
        // foreground #171717, muted-foreground #737373, border ~#e5e5e5.
        ink: {
          50: "#fafafa",
          100: "#e5e5e5",
          300: "#a3a3a3",
          500: "#737373",
          700: "#404040",
          800: "#262626",
          900: "#171717",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "Segoe UI",
          "system-ui",
          "-apple-system",
          "Roboto",
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
      },
      boxShadow: {
        // Flat, near-zero elevation to match tab2pbi's flat surfaces.
        card: "0 1px 2px rgba(0,0,0,0.04), 0 1px 3px rgba(0,0,0,0.08)",
        cardhover: "0 4px 12px rgba(0,0,0,0.10)",
      },
    },
  },
  plugins: [],
};
