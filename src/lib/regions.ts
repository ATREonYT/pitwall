/**
 * Country options for the team form, derived from the runtime's ICU data instead of a
 * hand-maintained list. Codes are ISO 3166-1 alpha-2 (SPEC §4.1 "country (ISO)").
 */
const NOT_COUNTRIES = new Set(["EU", "EZ", "UN", "QO", "XA", "XB", "ZZ"]);

export interface RegionOption {
  code: string;
  name: string;
}

export function regionOptions(locale = "en"): RegionOption[] {
  const names = new Intl.DisplayNames([locale], { type: "region", fallback: "none" });
  const options: RegionOption[] = [];
  for (let first = 65; first <= 90; first++) {
    for (let second = 65; second <= 90; second++) {
      const code = String.fromCharCode(first, second);
      if (NOT_COUNTRIES.has(code)) continue;
      const name = names.of(code);
      if (name && name !== code) options.push({ code, name });
    }
  }
  return options.sort((a, b) => a.name.localeCompare(b.name, locale));
}
