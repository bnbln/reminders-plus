/**
 * Design tokens – Redesign Route B „Nativ, fett, still“.
 *
 * Source of truth: reminders-plus-redesign.pen (Route B + Edge Cases).
 * Exact per-screen values: docs/redesign-route-b/pen-spec/*.json.
 * Summary: docs/redesign-route-b/HANDOFF.md.
 *
 * Brand rules: orange (`accent`) means "done" and the add button – nothing else.
 * Primary buttons are filled with `label` (black in light, white in dark).
 */

import { Platform } from 'react-native';

/** Signal orange. Identical in light and dark. */
export const BRAND_ACCENT = '#FF4F00';

/** Heatmap fill steps from the Pen file: accent at 0 / 25 / 50 / 75 / 100 %. */
const HEATMAP_ALPHAS = ['00', '40', '80', 'C0', 'FF'] as const;
export type HeatmapLevel = 0 | 1 | 2 | 3 | 4;

type Shadow = {
  color: string;
  offsetY: number;
  blur: number;
};

type GlassStyle = {
  /** `GlassSurface` tint / fallback background. */
  tint: string;
  /** 1 pt hairline around the glass. */
  border: string;
  shadow: Shadow;
};

const light = {
  accent: BRAND_ACCENT,
  /** Text and primary (filled) buttons. */
  label: '#000000',
  /** Meta lines, section counts, date line. */
  secondaryLabel: '#3C3C4399',
  /** "/8", empty rings, placeholder, chevrons. */
  tertiaryLabel: '#C7C7CC',
  /** Title of completed rows. */
  completedLabel: '#AEAEB2',
  /** Disclosure chevrons (same in both modes in the Pen file). */
  chevron: '#C7C7CC',
  /** Screen background (systemGroupedBackground). */
  background: '#F2F2F7',
  /** Inset groups, cards (secondarySystemGroupedBackground). */
  surface: '#FFFFFF',
  /** 0.5 pt hairline, inset 54 pt. */
  separator: '#3C3C4326',
  /** Empty day cell. */
  cellEmpty: '#0000000F',
  /** Empty day cell on first launch (E1): fill + 1 pt border. */
  cellPlaceholder: '#0000000A',
  cellPlaceholderBorder: '#0000001F',
  /** Empty mini cell in list progress (B5). */
  cellMini: '#0000001A',
  /** Empty heatmap cell. */
  heatmapEmpty: '#0000000F',
  /** Text/icon on top of `label`-filled buttons. */
  onLabel: '#FFFFFF',
  /** Text/icon on top of `accent`. */
  onAccent: '#FFFFFF',
  /** Square badges in detail rows (B3). */
  badge: '#1C1C1E',
  onBadge: '#FFFFFF',
  /** Destructive icon (delete). */
  destructive: '#FF3B30',
  /** Parse chips under the quick-add field (B2). */
  accentSubtle: '#FF4F0014',
  /** Orange plus on suggestion rows (E1). */
  accentSoft: '#FF4F001A',
  /** Dim behind sheets: quick add (B2) / limit sheet (E6). */
  scrim: '#00000040',
  scrimStrong: '#00000059',
  /** Selected tab pill inside the tab capsule. */
  tabSelected: '#0000000D',
  /** Inactive tab icon + label. */
  tabInactive: '#000000',
  plusTint: '#FF4F00F2',

  // Legacy aliases – existing screens read these keys.
  text: '#000000',
  tint: BRAND_ACCENT,
  icon: '#8E8E93',
  tabIconDefault: '#000000',
  tabIconSelected: BRAND_ACCENT,
};

// Dark values come from E7 (Heute) and the always-dark B4/E3. Screens that only
// exist in light in the Pen file (B2, B3, B5, E1, E6) have no dark mockup:
// badge, destructive, accentSubtle/Soft, scrim*, cellPlaceholder* and cellMini
// are derived here (iOS dark system colours / higher alpha on black).
const dark: typeof light = {
  accent: BRAND_ACCENT,
  label: '#FFFFFF',
  secondaryLabel: '#8E8E93',
  tertiaryLabel: '#48484A',
  completedLabel: '#636366',
  chevron: '#C7C7CC',
  background: '#000000',
  surface: '#1C1C1E',
  separator: '#FFFFFF1F',
  cellEmpty: '#FFFFFF1F',
  cellPlaceholder: '#FFFFFF0A',
  cellPlaceholderBorder: '#FFFFFF1F',
  cellMini: '#FFFFFF26',
  heatmapEmpty: '#FFFFFF14',
  onLabel: '#000000',
  onAccent: '#FFFFFF',
  badge: '#3A3A3C',
  onBadge: '#FFFFFF',
  destructive: '#FF453A',
  accentSubtle: '#FF4F0029',
  accentSoft: '#FF4F0033',
  scrim: '#00000066',
  scrimStrong: '#00000080',
  tabSelected: '#FFFFFF1F',
  tabInactive: '#FFFFFF',
  /** Plus button keeps full orange in dark mode (E7). */
  plusTint: BRAND_ACCENT,

  text: '#FFFFFF',
  tint: BRAND_ACCENT,
  icon: '#8E8E93',
  tabIconDefault: '#FFFFFF',
  tabIconSelected: BRAND_ACCENT,
};

export const Colors = { light, dark };

export type ThemeName = keyof typeof Colors;
export type ThemeColors = typeof light;

/**
 * Regular glass (tab capsule, toolbar buttons, search field) per mode.
 * Light: B Glass Button / B Tab Bar · Dark: overrides in E7.
 */
export const GlassStyles: Record<ThemeName, GlassStyle> = {
  light: {
    tint: '#FFFFFF8C',
    border: '#FFFFFFCC',
    shadow: { color: '#0000001A', offsetY: 4, blur: 16 },
  },
  dark: {
    tint: '#2C2C2EA6',
    border: '#FFFFFF26',
    shadow: { color: '#00000040', offsetY: 4, blur: 16 },
  },
};

/**
 * "Verlauf" (B4/E3) is always dark and uses white with alpha instead of
 * the system greys.
 */
export const HistoryColors = {
  background: '#000000',
  surface: '#1C1C1E',
  label: '#FFFFFF',
  secondaryLabel: '#FFFFFF99',
  tertiaryLabel: '#FFFFFF66',
  body: '#FFFFFFB3',
  todayOutline: '#FFFFFF26',
} as const;

/**
 * Light screen background. Kept for existing imports; matches
 * `Colors.light.background` (systemGroupedBackground).
 */
export const LIGHT_ACCENT_SCREEN_BACKGROUND = light.background;

/** Heatmap fill for an activity level (0 = empty). */
export function heatmapColor(level: HeatmapLevel, theme: ThemeName): string {
  if (level === 0) return Colors[theme].heatmapEmpty;
  return `${BRAND_ACCENT}${HEATMAP_ALPHAS[level]}`;
}

/** Glass surfaces that look the same in both modes. */
export const Glass = {
  /** Plus button (B Add): 1 pt border, orange glow. */
  plus: {
    border: '#FFFFFF40',
    shadow: { color: '#FF4F0040', offsetY: 4, blur: 14 },
  },
  /** Toast capsule (E2/E4). */
  toast: {
    tint: '#000000D9',
    actionBackground: '#FFFFFF26',
    shadow: { color: '#00000026', offsetY: 6, blur: 20 },
  },
} as const;

/** @deprecated Use `Colors[theme].plusTint` / `Glass.toast.tint`. */
export const GlassTint = {
  accent: light.plusTint,
  toast: Glass.toast.tint,
} as const;

/**
 * Type scale from the Pen file (SF Pro via system font).
 * `lineHeight` is absolute (Pen stores multipliers; converted here).
 * Mockups use Inter as a stand-in – always render with the system font.
 */
export const Typography = {
  // Big numbers – one per screen, weight 900.
  historyNumber: { fontSize: 180, fontWeight: '900', letterSpacing: -12, lineHeight: 162 },
  hero: { fontSize: 96, fontWeight: '900', letterSpacing: -5, lineHeight: 86 },
  paywallTitle: { fontSize: 64, fontWeight: '900', letterSpacing: -3, lineHeight: 63 },
  heroDenominator: { fontSize: 40, fontWeight: '800', letterSpacing: -1.5, lineHeight: 60 },
  tileNumber: { fontSize: 34, fontWeight: '900', letterSpacing: -1.2 },
  streakNumber: { fontSize: 28, fontWeight: '900', letterSpacing: -1 },
  statValue: { fontSize: 28, fontWeight: '800', letterSpacing: -0.8 },

  // Titles.
  largeTitle: { fontSize: 34, fontWeight: '800', letterSpacing: -0.8 },
  detailTitle: { fontSize: 30, fontWeight: '800', letterSpacing: -0.8, lineHeight: 33 },
  sheetHeadline: { fontSize: 28, fontWeight: '900', letterSpacing: -1, lineHeight: 31 },
  composeInput: { fontSize: 26, fontWeight: '800', letterSpacing: -0.6 },
  emptyTitle: { fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  historyCaption: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4 },
  section: { fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  subheadline: { fontSize: 20, fontWeight: '700' },

  // Body.
  row: { fontSize: 17, fontWeight: '400' },
  rowEmphasized: { fontSize: 17, fontWeight: '700' },
  button: { fontSize: 17, fontWeight: '700' },
  dateLine: { fontSize: 15, fontWeight: '600' },
  sectionCount: { fontSize: 15, fontWeight: '600', lineHeight: 24 },
  disclosure: { fontSize: 15, fontWeight: '500' },
  body: { fontSize: 15, fontWeight: '400', lineHeight: 21 },
  buttonSmall: { fontSize: 15, fontWeight: '700' },
  meta: { fontSize: 14, fontWeight: '400' },
  action: { fontSize: 14, fontWeight: '700' },
  caption: { fontSize: 13, fontWeight: '600' },
  captionMedium: { fontSize: 13, fontWeight: '500' },
  footnote: { fontSize: 13, fontWeight: '400' },
  link: { fontSize: 13, fontWeight: '700' },
  /** Uppercase list label above the detail title (B3). */
  overline: { fontSize: 13, fontWeight: '700', letterSpacing: 0.8 },
  legend: { fontSize: 12, fontWeight: '600' },
  /** Uppercase widget labels (E9). */
  widgetLabel: { fontSize: 12, fontWeight: '800', letterSpacing: 0.6 },
  tabLabel: { fontSize: 10, fontWeight: '600' },
} as const;

export const Radii = {
  /** Inset groups (task cards, settings groups). */
  insetGroup: 26,
  /** Smart tiles, cards. */
  card: 24,
  /** Sheet top corners. */
  sheet: 38,
  /** Tab capsule (62 pt high). */
  tabCapsule: 31,
  /** Selected pill inside the tab capsule. */
  tabPill: 27,
  /** Toast capsule (56 pt high). */
  toast: 28,
  /** Filled primary buttons are capsules: radius = height / 2 (56–60 pt high). */
  buttonCapsule: 999,
  /** Inline compact buttons ("Alle auf heute", "Im Archiv suchen", toast action). */
  buttonCompact: 16,
  buttonCompactLarge: 20,
  /** 44 pt round glass toolbar button. */
  glassButton: 22,
  /** 62 pt plus button – rounded square (logo shape), not a circle. */
  plusButton: 22,
  /** Logo at 120 pt (App-Icon, paywall). */
  logo: 27,
  /** 30 pt square badges in detail rows. */
  badge: 8,
  /** Day cells and heatmap cells. */
  cell: 5,
} as const;

/** Rounded-square radius for a cell of the given edge length (≈ 28 %). */
export function cellRadius(size: number): number {
  return Math.round(size * 0.28);
}

export const Spacing = {
  /** Horizontal screen margin. */
  screen: 20,
  /** Between hero, sections and groups. */
  sectionGap: 22,
  /** Inside the hero (title, date, count, cells). */
  heroGap: 14,
  /** Section header → inset group. */
  sectionHeaderGap: 8,
  /** Section header horizontal inset. */
  sectionHeaderInset: 4,
  rowVertical: 12,
  rowHorizontal: 16,
  /** Ring → text inside a row. */
  rowGap: 14,
  /** Separator inset from the leading edge of an inset group. */
  separatorInset: 54,
  /** Toolbar buttons. */
  toolbarGap: 10,
  /** Tab bar: outer padding [top, horizontal, bottom] and gap to the plus button. */
  tabBarTop: 6,
  tabBarHorizontal: 20,
  tabBarBottom: 28,
  tabBarGap: 12,
} as const;

export const Sizes = {
  glassButton: 44,
  glassButtonIcon: 20,
  plusButton: 62,
  /** Plus glyph inside the 62 pt button. */
  plusGlyph: 26,
  plusGlyphStroke: 6.5,
  tabBarHeight: 62,
  tabIcon: 24,
  ring: 24,
  ringStroke: 2,
  /** Check icon inside a filled ring. */
  ringCheck: 14,
  flag: 16,
  separator: 0.5,
  dayCellHeight: 20,
  dayCellGap: 5,
  heatmapCell: 18,
  heatmapGap: 5,
  toastHeight: 56,
  /** Primary capsule buttons: paywall CTA 58, sheet CTA 56. */
  primaryButton: 58,
  primaryButtonCompact: 56,
  badge: 30,
  logo: 120,
} as const;

export function shadowStyle(shadow: Shadow) {
  return {
    shadowColor: shadow.color.slice(0, 7),
    shadowOpacity: parseInt(shadow.color.slice(7, 9) || 'FF', 16) / 255,
    shadowOffset: { width: 0, height: shadow.offsetY },
    shadowRadius: shadow.blur / 2,
  };
}

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
