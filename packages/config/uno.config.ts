import { defineConfig, presetAttributify, presetTypography, presetWind3 } from "unocss";

/**
 * Shared UnoCSS config — single source of truth for the platform's CSS engine.
 *
 * - presetWind3:       Tailwind-v3-compatible utilities (grid, text-xs, rounded-md,
 *                      stone/rose/emerald classes work pixel-for-pixel).
 * - presetAttributify: opt-in attributify syntax on touched components.
 * - presetTypography:  replaces @tailwindcss/typography (prose classes).
 *
 * Design tokens live in apps/web/src/styles/tokens.css as CSS custom properties.
 * This file owns the utility engine + the overflow-guard preflight.
 */
export default defineConfig({
  presets: [presetWind3(), presetAttributify(), presetTypography()],

  /**
   * Overflow-guard preflight — structural CSS that holds regardless of which
   * utilities a component uses. Nothing overflowing or overlapping escapes the
   * rendering engine.
   */
  preflights: [
    {
      layer: "overflow-guard",
      getCSS: () => `
        html, body { max-width: 100%; overflow-x: clip; }
        img, video, svg, canvas, iframe, embed, object { max-width: 100%; }
        :where(p, h1, h2, h3, h4, h5, h6, span, a, li, td, th) {
          overflow-wrap: break-word;
        }
      `,
    },
  ],

  layers: {
    "overflow-guard": 1,
    default: 10,
  },
});
