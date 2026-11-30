import { config as defaultConfig } from '@tamagui/config/v3';
import { createTamagui } from 'tamagui';

/**
 * Tamagui configuration for I.R.I.S.
 *
 * We start from the default v3 preset (which gives us animations, fonts,
 * spacing/radius tokens, and every component's built-in sub-themes) and
 * override two things on top of it: the base light/dark neutrals (below),
 * and the `accent` sub-themes (further down).
 *
 * Why override the base neutrals at all: the stock v3 preset's `color10`
 * (the token almost every screen uses for secondary text — subtitles,
 * timestamps, stat labels, empty-state copy) fails WCAG AA contrast against
 * the stock background in *both* modes — measured ~3.3:1 in dark
 * (`#626262` on `#050505`) and ~3.9:1 in light (`hsl(0,0%,50.3%)` on
 * `#fff`), against a 4.5:1 minimum for body-sized text. Since `color10` is
 * used pervasively (see every feature screen), that alone reads as "half
 * the labels are basically invisible" — which is exactly what was reported.
 * `background`/`color`/`color10`/`borderColor`/`placeholderColor` are the
 * only semantic tokens any screen in this app actually consumes (confirmed
 * by grep), so those are the only ones we touch here; everything else
 * (component sub-themes, animations, radii, the color1-12 ramps used
 * internally for hover/press states) stays exactly as the preset ships it.
 *
 * The new values below are a Material Design 3-inspired dark/light pair
 * (M3's own `#121212` dark-surface baseline, plus warm neutrals rather than
 * pure black/white) with every text-on-background pairing re-checked for
 * >= 4.5:1 contrast — see the ratios noted inline.
 *
 * To customize further:
 *   - colors: extend `tokens.color` and add semantic entries in `themes`
 *   - typography: swap `@tamagui/font-inter` for another font package
 *   - spacing/radii: extend `tokens.space`, `tokens.radius`
 */
type ThemeDef = typeof defaultConfig.themes.light;

const baseOverrides: { light: Partial<ThemeDef>; dark: Partial<ThemeDef> } = {
  light: {
    background: '#FAF9F6', // warm off-white "surface", not stock #fff
    color: '#1B1B18', // primary text — ~17.5:1 on background
    color10: '#4A4740', // secondary text — ~8.4:1 on background (was ~3.9:1)
    borderColor: '#DDD8CE', // warm tan-gray card/divider border
    placeholderColor: '#8A8578',
    color2: '#FFFFFF', // card surface, lifts off the warm background
    color3: '#F1EFEA', // pressed / subtle fill
    color4: '#E6E2D9', // progress tracks
  },
  dark: {
    background: '#121212', // Material 3's own recommended dark-surface baseline
    color: '#E3E3E0', // primary text — ~16.9:1 on background
    color10: '#A6A69F', // secondary text — ~7.7:1 on background (was ~3.3:1)
    borderColor: '#2A2C27',
    placeholderColor: '#6B6D64',
    color2: '#1B1C1A', // card surface
    color3: '#232521', // pressed / subtle fill
    color4: '#2E302B', // progress tracks
  },
};

/**
 * `accent` is our one brand accent color, used via `theme="accent"` for
 * primary CTAs (submit buttons, FABs, selected toggle states) instead of
 * `theme="active"` — "active" is Tamagui's *pressed-state* sub-theme, not a
 * primary-button color. On React Native every color family's `_Button` and
 * `_active` sub-themes leave `color` undefined (there's no CSS cascade to
 * fall back through like on web), which is why buttons using them rendered
 * with invisible/illegible labels. `accent` pins an explicit, contrast-
 * checked `color` on every sub-theme we actually render, so labels are
 * never undefined.
 *
 * Previously sourced from Tamagui's stock "blue" family; repointed to
 * "green" for a wellness-appropriate primary (health/vitality, and simply
 * not another blue-on-neutral app) — still one of Tamagui's own pre-tuned,
 * accessible ramps, so button-label contrast is inherited for free.
 */
// Tamagui's public `ThemesOut` type doesn't expose per-component sub-themes
// (e.g. `light_blue_Button`) even though they exist on the runtime themes
// object, so we read the source palette through an untyped alias, then cast
// each entry back to the real theme shape so the merged `themes` map keeps
// precise, literal keys — that's what lets `ThemeName` (and therefore
// `theme="accent"` prop typing) pick up the new theme.
const rawThemes = defaultConfig.themes as unknown as Record<string, ThemeDef>;

function accentSubTheme(sourceKey: string, colorSourceKey: string): ThemeDef {
  return { ...rawThemes[sourceKey], color: rawThemes[colorSourceKey].color };
}

const accentThemes: Record<
  | 'light_accent'
  | 'light_accent_Button'
  | 'light_accent_active'
  | 'light_accent_active_Button'
  | 'dark_accent'
  | 'dark_accent_Button'
  | 'dark_accent_active'
  | 'dark_accent_active_Button',
  ThemeDef
> = {
  light_accent: accentSubTheme('light_green', 'light_green'),
  light_accent_Button: accentSubTheme('light_green_Button', 'light_green'),
  light_accent_active: accentSubTheme('light_green_active', 'light_green'),
  light_accent_active_Button: accentSubTheme('light_green_active_Button', 'light_green'),
  dark_accent: accentSubTheme('dark_green', 'dark_green'),
  dark_accent_Button: accentSubTheme('dark_green_Button', 'dark_green'),
  dark_accent_active: accentSubTheme('dark_green_active', 'dark_green'),
  dark_accent_active_Button: accentSubTheme('dark_green_active_Button', 'dark_green'),
};

export const tamaguiConfig = createTamagui({
  ...defaultConfig,
  themes: {
    ...defaultConfig.themes,
    light: { ...defaultConfig.themes.light, ...baseOverrides.light },
    dark: { ...defaultConfig.themes.dark, ...baseOverrides.dark },
    ...accentThemes,
  },
});

export type AppConfig = typeof tamaguiConfig;

declare module 'tamagui' {
  interface TamaguiCustomConfig extends AppConfig {}
}

export default tamaguiConfig;
