/**
 * Country options for the team form: the ISO 3166-1 alpha-2 codes in use (SPEC §4.1 "country
 * (ISO)"), named in the reader's language by the runtime's ICU data. A fixed list rather than every
 * two-letter pair ICU can name, which also names retired codes (UK, SU, YU, DD) and would list the
 * same country twice.
 */
const ISO_CODES = [
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ",
  "BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ",
  "CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ",
  "DE DJ DK DM DO DZ",
  "EC EE EG EH ER ES ET",
  "FI FJ FK FM FO FR",
  "GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY",
  "HK HM HN HR HT HU",
  "ID IE IL IM IN IO IQ IR IS IT",
  "JE JM JO JP",
  "KE KG KH KI KM KN KP KR KW KY KZ",
  "LA LB LC LI LK LR LS LT LU LV LY",
  "MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ",
  "NA NC NE NF NG NI NL NO NP NR NU NZ",
  "OM",
  "PA PE PF PG PH PK PL PM PN PR PS PT PW PY",
  "QA",
  "RE RO RS RU RW",
  "SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ",
  "TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ",
  "UA UG UM US UY UZ",
  "VA VC VE VG VI VN VU",
  "WF WS",
  // Kosovo has no ISO code of its own yet; XK is the one the EU, the IMF and most forms use.
  "XK",
  "YE YT",
  "ZA ZM ZW",
]
  .join(" ")
  .split(" ");

/** Every code a team or a beta request may give as its country. */
export const COUNTRY_CODES: ReadonlySet<string> = new Set(ISO_CODES);

export function isCountryCode(code: string): boolean {
  return COUNTRY_CODES.has(code);
}

export interface RegionOption {
  code: string;
  name: string;
}

export function regionOptions(locale = "en"): RegionOption[] {
  const names = new Intl.DisplayNames([locale], { type: "region", fallback: "none" });
  const seen = new Set<string>();
  const options: RegionOption[] = [];
  for (const code of ISO_CODES) {
    const name = names.of(code);
    // A name the runtime does not know, or one already listed, would be a blank or a double row.
    if (!name || name === code || seen.has(name)) continue;
    seen.add(name);
    options.push({ code, name });
  }
  return options.sort((a, b) => a.name.localeCompare(b.name, locale));
}
