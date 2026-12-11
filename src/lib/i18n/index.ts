import { DEFAULT_LOCALE, isSupportedLocale, type Locale } from "./config";
import { enDictionary } from "./dictionaries/en";
import { trDictionary } from "./dictionaries/tr";
import type { Dictionary } from "./types";

const DICTIONARIES: Record<Locale, Dictionary> = {
  en: enDictionary,
  tr: trDictionary,
};

export function getDictionary(locale: string | undefined): Dictionary {
  const safeLocale: Locale = isSupportedLocale(locale) ? locale : DEFAULT_LOCALE;
  return DICTIONARIES[safeLocale];
}

export * from "./config";
export * from "./types";
