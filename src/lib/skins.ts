import { CafeSkin } from "@/types/cafe";

export interface SkinPalette {
  id: CafeSkin;
  label: string;
  description: string;
  isDark: boolean;
  previewBg: string;
  previewAccent: string;
  vars: {
    bg: string;
    surface: string;
    surfaceElevated: string;
    border: string;
    ink: string;
    muted: string;
    accent: string;
    accentInk: string;
  };
}

export const CAFE_SKINS: Record<CafeSkin, SkinPalette> = {
  espresso: {
    id: "espresso",
    label: "Espresso & Gold",
    description: "Dark roasted espresso with antique gold accents",
    isDark: true,
    previewBg: "#120D0A",
    previewAccent: "#D4A857",
    vars: {
      bg: "18 13 10", // #120D0A
      surface: "28 21 16", // #1C1510
      surfaceElevated: "39 29 22", // #271D16
      border: "64 49 38", // #403126
      ink: "245 237 226", // #F5EDE2
      muted: "180 164 148", // #B4A494
      accent: "212 168 87", // #D4A857
      accentInk: "22 15 10", // #160F0A
    },
  },
  matcha: {
    id: "matcha",
    label: "Ceremonial Matcha",
    description: "Deep forest tea-house green with warm sage & cream",
    isDark: true,
    previewBg: "#0E1813",
    previewAccent: "#A3C985",
    vars: {
      bg: "14 24 19", // #0E1813
      surface: "21 35 28", // #15231C
      surfaceElevated: "29 47 38", // #1D2F26
      border: "47 74 60", // #2F4A3C
      ink: "241 244 235", // #F1F4EB
      muted: "167 184 168", // #A7B8A8
      accent: "163 201 133", // #A3C985
      accentInk: "14 24 19", // #0E1813
    },
  },
  rose: {
    id: "rose",
    label: "Velvet Rose",
    description: "Warm cacao plum with dusty rose & champagne gold",
    isDark: true,
    previewBg: "#191014",
    previewAccent: "#E295A6",
    vars: {
      bg: "25 16 20", // #191014
      surface: "37 24 30", // #25181E
      surfaceElevated: "49 32 40", // #312028
      border: "76 50 61", // #4C323D
      ink: "249 238 242", // #F9EEF2
      muted: "189 162 172", // #BDA2AC
      accent: "226 149 166", // #E295A6
      accentInk: "25 16 20", // #191014
    },
  },
  light: {
    id: "light",
    label: "Travertine Sunlit",
    description: "Warm parchment linen with roasted umber & burnished brass",
    isDark: false,
    previewBg: "#FAF5EE",
    previewAccent: "#9E6424",
    vars: {
      bg: "250 245 238", // #FAF5EE
      surface: "255 252 247", // #FFFCF7
      surfaceElevated: "242 234 222", // #F2EADE
      border: "223 211 195", // #DFD3C3
      ink: "34 25 19", // #221913
      muted: "110 95 82", // #6E5F52
      accent: "158 100 36", // #9E6424
      accentInk: "255 252 247", // #FFFCF7
    },
  },
};

export function hexToRgbTriplet(hex: string): string | null {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r} ${g} ${b}`;
}

export function getSkinStyleVars(
  skin: CafeSkin,
  accentOverride?: string | null
): Record<string, string> {
  const palette = CAFE_SKINS[skin] ?? CAFE_SKINS.espresso;
  const customAccent = accentOverride ? hexToRgbTriplet(accentOverride) : null;

  return {
    "--skin-bg": palette.vars.bg,
    "--skin-surface": palette.vars.surface,
    "--skin-surface-elevated": palette.vars.surfaceElevated,
    "--skin-border": palette.vars.border,
    "--skin-ink": palette.vars.ink,
    "--skin-muted": palette.vars.muted,
    "--skin-accent": customAccent ?? palette.vars.accent,
    "--skin-accent-ink": palette.vars.accentInk,
    colorScheme: palette.isDark ? "dark" : "light",
  };
}
