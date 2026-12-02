/** localStorage key — Vesper welcome card dismissed state (client-only). */
export const VESPER_WELCOME_STORAGE_KEY = "vesper_welcome_dismissed";

/** Christmas welcome uses the same dismiss key so users only see one seasonal variant per session arc. */
export function isChristmasWelcomeTheme(themeId: string | null | undefined): boolean {
  return themeId === "christmas";
}

/** Stand-in cutout until mascot art lands (`data/mascot/vesper/vesper-elf-cutout.png`). */
export const VESPER_CHRISTMAS_CUTOUT_SRC = "/mascot/vesper/vesper-chipper-cutout.png";
