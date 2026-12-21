import { en, type Dictionary } from "./en";
import { sq } from "./sq";
import { mk } from "./mk";
import { de } from "./de";

export const locales = ["en", "sq", "mk", "de"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

// Order matters: this is the order of the language switcher.
export const localeLabels: Record<Locale, { short: string; name: string; htmlLang: string }> = {
  en: { short: "EN", name: "English", htmlLang: "en" },
  sq: { short: "SQ", name: "Shqip", htmlLang: "sq" },
  mk: { short: "MK", name: "Македонски", htmlLang: "mk" },
  de: { short: "DE", name: "Deutsch", htmlLang: "de" },
};

const dictionaries: Record<Locale, Dictionary> = { en, sq, mk, de };

export function isLocale(value: string | undefined): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}

/** Turn the optional `[...locale]` route param into a Locale (undefined = English at the root). */
export function localeFromParam(param: string | undefined): Locale | null {
  if (param === undefined || param === "") return defaultLocale;
  if (param !== defaultLocale && isLocale(param)) return param;
  return null;
}

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

/** Build a URL for a page in a given locale. English lives at the root, others under /sq /mk /de. */
export function localePath(locale: Locale, path = ""): string {
  const clean = path.replace(/^\/+|\/+$/g, "");
  const prefix = locale === defaultLocale ? "" : `/${locale}`;
  return clean ? `${prefix}/${clean}` : prefix || "/";
}

/** Route params for getStaticPaths: undefined = the English root. */
export const staticLocaleParams = locales.map((l) => ({
  params: { locale: l === defaultLocale ? undefined : l },
}));

export type { Dictionary };
