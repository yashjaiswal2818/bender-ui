"use client";

import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Check, ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PhoneInfo {
  /** Country picked, as an ISO 3166-1 code such as "IN" */
  country: string;
  /** Country calling code without the plus, such as "91" */
  dial: string;
  /** The number's digits without the country code and without a trunk prefix */
  digits: string;
  /** The length is one a real number in this country can have. This does not check the number itself: use a full validator before you rely on it. */
  possible: boolean;
  /** The number the way people write it for another country, such as "+91 81234 56789" */
  international: string;
}

export interface PhoneInputProps {
  /** Controlled value in E.164 form, such as "+918123456789", or "" when empty */
  value?: string;
  /** Value to start with when you do not control it */
  defaultValue?: string;
  /** Called on every edit with the E.164 value ("" while empty) and what is known about it */
  onChange?: (value: string, info: PhoneInfo) => void;
  /** Country to start with, as an ISO 3166-1 code */
  defaultCountry?: string;
  /** Countries to list first, as ISO codes */
  preferred?: string[];
  /** Placeholder for the number. By default a real example number for the chosen country. */
  placeholder?: string;
  /** Turns the field off */
  disabled?: boolean;
  /** Mark the field as invalid from outside, for example after a failed submit */
  invalid?: boolean;
  /** Name for a hidden input, so the E.164 number is sent with a form */
  name?: string;
  /** Accessible name for the number field */
  label?: string;
  /** Focus the number field on mount */
  autoFocus?: boolean;
  /** Additional classes */
  className?: string;
}

// <core>
const DATA = [
  "AF|Afghanistan|93|9|## ### ####|701234567|0",
  "AX|Åland Islands|358|5,6,7,8,9,10,11,12|## #######|412345678|0",
  "AL|Albania|355|6,7,8,9|## ### ####|672123456|0",
  "DZ|Algeria|213|8,9|### ## ## ##|551234567|0",
  "AS|American Samoa|1|10|### ### ####|6847331234|1",
  "AD|Andorra|376|6,8,9|### ###|312345|",
  "AO|Angola|244|9|### ### ###|923123456|",
  "AI|Anguilla|1|10|### ### ####|2642351234|1",
  "AG|Antigua & Barbuda|1|10|### ### ####|2684641234|1",
  "AR|Argentina|54|10,11|# ## #### ####|91123456789|0",
  "AM|Armenia|374|8|## ######|77123456|0",
  "AW|Aruba|297|7|### ####|5601234|",
  "AC|Ascension Island|247|5,6|#####|40123|",
  "AU|Australia|61|5,6,7,8,9,10,12|### ### ###|412345678|0",
  "AT|Austria|43|4,5,6,7,8,9,10,11,12,13|### ######|664123456|0",
  "AZ|Azerbaijan|994|9|## ### ## ##|401234567|0",
  "BS|Bahamas|1|10|### ### ####|2423591234|1",
  "BH|Bahrain|973|8|#### ####|36001234|",
  "BD|Bangladesh|880|6,7,8,9,10|#### ######|1812345678|0",
  "BB|Barbados|1|10|### ### ####|2462501234|1",
  "BY|Belarus|375|6,7,8,9,10,11|## ### ## ##|294911911|8",
  "BE|Belgium|32|8,9|### ## ## ##|450001234|0",
  "BZ|Belize|501|7,11|### ####|6221234|",
  "BJ|Benin|229|10|## ## ## ## ##|0195123456|",
  "BM|Bermuda|1|10|### ### ####|4413701234|1",
  "BT|Bhutan|975|7,8|## ## ## ##|17123456|",
  "BO|Bolivia|591|8,9|########|71234567|0",
  "BA|Bosnia & Herzegovina|387|8,9|## ### ###|61123456|0",
  "BW|Botswana|267|7,8,10|## ### ###|71123456|",
  "BR|Brazil|55|8,9,10,11|## ##### ####|11961234567|0",
  "IO|British Indian Ocean Territory|246|7|### ####|3801234|",
  "VG|British Virgin Islands|1|10|### ### ####|2843001234|1",
  "BN|Brunei|673|7|### ####|7123456|",
  "BG|Bulgaria|359|6,7,8,9,12|## ### ###|43012345|0",
  "BF|Burkina Faso|226|8|## ## ## ##|70123456|",
  "BI|Burundi|257|8|## ## ## ##|79561234|",
  "KH|Cambodia|855|8,9,10|## ### ###|91234567|0",
  "CM|Cameroon|237|8,9|# ## ## ## ##|671234567|",
  "CA|Canada|1|7,10|### ### ####|5062345678|1",
  "CV|Cape Verde|238|7|### ## ##|9911234|",
  "BQ|Caribbean Netherlands|599|7|### ####|3181234|",
  "KY|Cayman Islands|1|10|### ### ####|3453231234|1",
  "CF|Central African Republic|236|8|## ## ## ##|70012345|",
  "TD|Chad|235|8|## ## ## ##|63012345|",
  "CL|Chile|56|9,10,11|# #### ####|221234567|",
  "CN|China|86|7,8,9,10,11,12|### #### ####|13123456789|0",
  "CX|Christmas Island|61|6,7,8,9,10,12|### ### ###|412345678|0",
  "CC|Cocos (Keeling) Islands|61|6,7,8,9,10,12|### ### ###|412345678|0",
  "CO|Colombia|57|8,10,11|### #######|3211234567|0",
  "KM|Comoros|269|7|### ## ##|3212345|",
  "CG|Congo - Brazzaville|242|9|## ### ####|061234567|",
  "CD|Congo - Kinshasa|243|7,8,9,10|### ### ###|991234567|0",
  "CK|Cook Islands|682|5|## ###|71234|",
  "CR|Costa Rica|506|8,10|#### ####|83123456|",
  "CI|Côte d’Ivoire|225|10|## ## ## ####|0123456789|",
  "HR|Croatia|385|7,8,9|## ### ####|921234567|0",
  "CU|Cuba|53|6,7,8,10|# #######|51234567|0",
  "CW|Curaçao|599|7,8|# ### ####|95181234|",
  "CY|Cyprus|357|8|## ######|96123456|",
  "CZ|Czechia|420|9,10,11,12|### ### ###|601123456|",
  "DK|Denmark|45|8|## ## ## ##|34412345|",
  "DJ|Djibouti|253|8|## ## ## ##|77831001|",
  "DM|Dominica|1|10|### ### ####|7672251234|1",
  "DO|Dominican Republic|1|10|### ### ####|8092345678|1",
  "EC|Ecuador|593|8,9,10,11|## ### ####|991234567|0",
  "EG|Egypt|20|8,9,10|## ########|1001234567|0",
  "SV|El Salvador|503|7,8,11|#### ####|70123456|",
  "GQ|Equatorial Guinea|240|9|### ### ###|222123456|",
  "ER|Eritrea|291|7|# ### ###|7123456|0",
  "EE|Estonia|372|7,8,10|#### ####|51234567|",
  "SZ|Eswatini|268|8,9|#### ####|76123456|",
  "ET|Ethiopia|251|9|## ### ####|911234567|0",
  "FK|Falkland Islands|500|5|#####|51234|",
  "FO|Faroe Islands|298|6|## ## ##|211234|",
  "FJ|Fiji|679|7,11|### ####|7012345|",
  "FI|Finland|358|5,6,7,8,9,10,11,12|## #######|412345678|0",
  "FR|France|33|9|# ## ## ## ##|612345678|0",
  "GF|French Guiana|594|9|### ## ## ##|694201234|0",
  "PF|French Polynesia|689|6,8,9|## ## ## ##|87123456|",
  "GA|Gabon|241|7,8|## ## ## ##|06031234|",
  "GM|Gambia|220|7,9|### ####|3012345|",
  "GE|Georgia|995|9|### ## ## ##|555123456|0",
  "DE|Germany|49|4,5,6,7,8,9,10,11,12,13,14,15|#### #######|15123456789|0",
  "GH|Ghana|233|8,9|## ### ####|231234567|0",
  "GI|Gibraltar|350|8|########|57123456|",
  "GR|Greece|30|10,11,12|### ### ####|6912345678|",
  "GL|Greenland|299|6|## ## ##|221234|",
  "GD|Grenada|1|10|### ### ####|4734031234|1",
  "GP|Guadeloupe|590|9|### ## ## ##|690001234|0",
  "GU|Guam|1|10|### ### ####|6713001234|1",
  "GT|Guatemala|502|8,11|#### ####|51234567|",
  "GG|Guernsey|44|7,9,10|#### ######|7781123456|0",
  "GN|Guinea|224|8,9|### ## ## ##|601123456|",
  "GW|Guinea-Bissau|245|7,9|### ### ###|955012345|",
  "GY|Guyana|592|7|### ####|6091234|",
  "HT|Haiti|509|8|## ## ####|34101234|",
  "HN|Honduras|504|8,11|#### ####|91234567|",
  "HK|Hong Kong SAR China|852|5,6,7,8,9,11|#### ####|51234567|",
  "HU|Hungary|36|8,9|## ### ####|201234567|06",
  "IS|Iceland|354|7,9|### ####|6111234|",
  "IN|India|91|8,9,10,11,12,13|##### #####|8123456789|0",
  "ID|Indonesia|62|7,8,9,10,11,12,13,14,15,16,17|### ### ###|812345678|0",
  "IR|Iran|98|4,5,6,7,10|### ### ####|9123456789|0",
  "IQ|Iraq|964|8,9,10|### ### ####|7912345678|0",
  "IE|Ireland|353|7,8,9,10|## ### ####|850123456|0",
  "IM|Isle of Man|44|10|#### ######|7924123456|0",
  "IL|Israel|972|7,8,9,10,11,12|## ### ####|502345678|0",
  "IT|Italy|39|6,7,8,9,10,11,12|### ### ####|3123456789|",
  "JM|Jamaica|1|10|### ### ####|8762101234|1",
  "JP|Japan|81|8,9,10,11,12,13,14,15,16,17|## #### ####|9012345678|0",
  "JE|Jersey|44|10|#### ######|7797712345|0",
  "JO|Jordan|962|8,9|# #### ####|790123456|0",
  "KZ|Kazakhstan|7|10,14|### ### ####|7710009998|8",
  "KE|Kenya|254|7,8,9,10|### ######|712123456|0",
  "KI|Kiribati|686|5,8|########|72001234|0",
  "XK|Kosovo|383|8,9,10,11,12|## ### ###|43201234|0",
  "KW|Kuwait|965|7,8|### #####|50012345|",
  "KG|Kyrgyzstan|996|9,10|### ### ###|700123456|0",
  "LA|Laos|856|8,9,10|## ## ### ###|2023123456|0",
  "LV|Latvia|371|8|## ### ###|21234567|",
  "LB|Lebanon|961|7,8|## ### ###|71123456|0",
  "LS|Lesotho|266|8|#### ####|50123456|",
  "LR|Liberia|231|7,8,9|## ### ####|770123456|0",
  "LY|Libya|218|9|## #######|912345678|0",
  "LI|Liechtenstein|423|7,9|### ### ###|660234567|0",
  "LT|Lithuania|370|8|### #####|61234567|0",
  "LU|Luxembourg|352|4,5,6,7,8,9,10,11|### ### ###|628123456|",
  "MO|Macao SAR China|853|7,8|#### ####|66123456|",
  "MG|Madagascar|261|9|## ## ### ##|321234567|0",
  "MW|Malawi|265|7,9|### ## ## ##|991234567|0",
  "MY|Malaysia|60|8,9,10|## ### ####|123456789|0",
  "MV|Maldives|960|7,10|### ####|7712345|",
  "ML|Mali|223|8|## ## ## ##|65012345|",
  "MT|Malta|356|8|#### ####|96961234|",
  "MH|Marshall Islands|692|7|### ####|2351234|1",
  "MQ|Martinique|596|9|### ## ## ##|696201234|0",
  "MR|Mauritania|222|8|## ## ## ##|22123456|",
  "MU|Mauritius|230|7,8,10|#### ####|52512345|",
  "YT|Mayotte|262|9|### ## ## ##|639012345|0",
  "MX|Mexico|52|10|### ### ####|2221234567|",
  "FM|Micronesia|691|7|### ####|3501234|",
  "MD|Moldova|373|8|### ## ###|62112345|0",
  "MC|Monaco|377|8,9|# ## ## ## ##|612345678|0",
  "MN|Mongolia|976|8,9,10|#### ####|88123456|0",
  "ME|Montenegro|382|8,9|## ### ###|60123456|0",
  "MS|Montserrat|1|10|### ### ####|6644923456|1",
  "MA|Morocco|212|9|# ## ## ## ##|650123456|0",
  "MZ|Mozambique|258|8,9|## ### ####|821234567|",
  "MM|Myanmar (Burma)|95|6,7,8,9,10|# ### ####|92123456|0",
  "NA|Namibia|264|8,9|## ### ####|811234567|0",
  "NR|Nauru|674|7|### ####|5551234|",
  "NP|Nepal|977|8,10,11|### #######|9841234567|0",
  "NL|Netherlands|31|5,6,7,8,9,10,11|# ########|612345678|0",
  "NC|New Caledonia|687|6|## ## ##|751234|",
  "NZ|New Zealand|64|5,6,7,8,9,10,11,12,13,14|## ### ####|211234567|0",
  "NI|Nicaragua|505|8|#### ####|81234567|",
  "NE|Niger|227|8|## ## ## ##|93123456|",
  "NG|Nigeria|234|10,11,12,13,14|### ### ####|8021234567|0",
  "NU|Niue|683|4,7|### ####|8884012|",
  "NF|Norfolk Island|672|6|# #####|381234|",
  "KP|North Korea|850|8,10|### ### ####|1921234567|0",
  "MK|North Macedonia|389|8|## ### ###|72345678|0",
  "MP|Northern Mariana Islands|1|10|### ### ####|6702345678|1",
  "NO|Norway|47|5,8|### ## ###|40612345|",
  "OM|Oman|968|7,8,9|#### ####|92123456|",
  "PK|Pakistan|92|8,9,10,11,12|### #######|3012345678|0",
  "PW|Palau|680|7|### ####|6201234|",
  "PS|Palestinian Territories|970|8,9,10|### ### ###|599123456|0",
  "PA|Panama|507|7,8,10,11|#### ####|61234567|",
  "PG|Papua New Guinea|675|7,8|#### ####|70123456|",
  "PY|Paraguay|595|6,7,8,9,10,11|### ######|961456789|0",
  "PE|Peru|51|8,9|### ### ###|912345678|0",
  "PH|Philippines|63|6,8,9,10,11,12,13|### ### ####|9051234567|0",
  "PL|Poland|48|6,7,8,9,10|### ### ###|512345678|",
  "PT|Portugal|351|9|### ### ###|912345678|",
  "PR|Puerto Rico|1|10|### ### ####|7872345678|1",
  "QA|Qatar|974|7,8,9,11|#### ####|33123456|",
  "RE|Réunion|262|9|### ## ## ##|692123456|0",
  "RO|Romania|40|6,9|### ### ###|712034567|0",
  "RU|Russia|7|10,14|### ### ## ##|9123456789|8",
  "RW|Rwanda|250|8,9|### ### ###|720123456|0",
  "WS|Samoa|685|5,6,7,10|## #####|7212345|",
  "SM|San Marino|378|8,10|## ## ## ##|66661212|",
  "ST|São Tomé & Príncipe|239|7|### ####|9812345|",
  "SA|Saudi Arabia|966|9,10|## ### ####|512345678|0",
  "SN|Senegal|221|9|## ### ## ##|701234567|",
  "RS|Serbia|381|6,7,8,9,10,11,12|## #######|601234567|0",
  "SC|Seychelles|248|7|# ### ###|2510123|",
  "SL|Sierra Leone|232|8|## ######|25123456|0",
  "SG|Singapore|65|8,10,11|#### ####|81234567|",
  "SX|Sint Maarten|1|10|### ### ####|7215205678|1",
  "SK|Slovakia|421|6,7,9|### ### ###|912123456|0",
  "SI|Slovenia|386|5,6,7,8|## ### ###|31234567|0",
  "SB|Solomon Islands|677|5,7|## #####|7421234|",
  "SO|Somalia|252|6,7,8,9|# #######|71123456|0",
  "ZA|South Africa|27|5,6,7,8,9,10|## ### ####|711234567|0",
  "KR|South Korea|82|5,6,8,9,10,11,12,13,14|## #### ####|1020000000|0",
  "SS|South Sudan|211|9|### ### ###|977123456|0",
  "ES|Spain|34|9|### ## ## ##|612345678|",
  "LK|Sri Lanka|94|9|## ### ####|712345678|0",
  "BL|St. Barthélemy|590|9|### ## ## ##|690001234|0",
  "SH|St. Helena|290|4,5|#####|51234|",
  "KN|St. Kitts & Nevis|1|10|### ### ####|8697652917|1",
  "LC|St. Lucia|1|10|### ### ####|7582845678|1",
  "MF|St. Martin|590|9|### ## ## ##|690001234|0",
  "PM|St. Pierre & Miquelon|508|6,9|## ## ##|551234|0",
  "VC|St. Vincent & Grenadines|1|10|### ### ####|7844301234|1",
  "SD|Sudan|249|9|## ### ####|911231234|0",
  "SR|Suriname|597|6,7|### ####|7412345|",
  "SJ|Svalbard & Jan Mayen|47|5,8|### ## ###|41234567|",
  "SE|Sweden|46|6,7,8,9,10,12|## ### ## ##|701234567|0",
  "CH|Switzerland|41|9,12|## ### ## ##|781234567|0",
  "SY|Syria|963|8,9|### ### ###|944567890|0",
  "TW|Taiwan|886|7,8,9,10,11|### ### ###|912345678|0",
  "TJ|Tajikistan|992|9|## ### ####|917123456|",
  "TZ|Tanzania|255|9|### ### ###|621234567|0",
  "TH|Thailand|66|8,9,10,13|## ### ####|812345678|0",
  "TL|Timor-Leste|670|7,8|#### ####|77212345|",
  "TG|Togo|228|8|## ## ## ##|90112345|",
  "TK|Tokelau|690|4,5,6,7|####|7290|",
  "TO|Tonga|676|5,7|### ####|7715123|",
  "TT|Trinidad & Tobago|1|10|### ### ####|8682911234|1",
  "TA|Tristan da Cunha|290|4|####|8999|",
  "TN|Tunisia|216|8|## ### ###|20123456|",
  "TR|Türkiye|90|7,10,12,13|### ### ## ##|5012345678|0",
  "TM|Turkmenistan|993|8|## ######|66123456|8",
  "TC|Turks & Caicos Islands|1|10|### ### ####|6492311234|1",
  "TV|Tuvalu|688|5,6,7|## ####|901234|",
  "VI|U.S. Virgin Islands|1|10|### ### ####|3406421234|1",
  "UG|Uganda|256|9|### ######|712345678|0",
  "UA|Ukraine|380|9,10|## ### ####|501234567|0",
  "AE|United Arab Emirates|971|5,6,7,8,9,10,11,12|## ### ####|501234567|0",
  "GB|United Kingdom|44|7,9,10|#### ######|7400123456|0",
  "US|United States|1|10|### ### ####|2015550123|1",
  "UY|Uruguay|598|4,5,6,7,8,9,10,11,12,13|## ### ###|94231234|0",
  "UZ|Uzbekistan|998|9|## ### ## ##|912345678|",
  "VU|Vanuatu|678|5,7|### ####|5912345|",
  "VA|Vatican City|39|6,7,8,9,10,11,12|### ### ####|3123456789|",
  "VE|Venezuela|58|10|### #######|4121234567|0",
  "VN|Vietnam|84|7,8,9,10|### ### ###|912345678|0",
  "WF|Wallis & Futuna|681|6,9|## ## ##|821234|",
  "EH|Western Sahara|212|9|# ## ## ## ##|650123456|0",
  "YE|Yemen|967|7,8,9|### ### ###|712345678|0",
  "ZM|Zambia|260|9|## #######|955123456|0",
  "ZW|Zimbabwe|263|7,9,10|## ### ####|712345678|0",
];

/** The country that owns a calling code shared by several */
const MAIN: Record<string, string> = {
  "1": "US",
  "7": "RU",
  "39": "IT",
  "44": "GB",
  "47": "NO",
  "61": "AU",
  "212": "MA",
  "262": "RE",
  "290": "SH",
  "358": "FI",
  "590": "GP",
  "599": "CW",
};

interface Country {
  iso: string;
  name: string;
  dial: string;
  /** Every length a number can have in this country, shortest first */
  lens: number[];
  min: number;
  max: number;
  /** Where the digits go, `#` for a digit */
  tpl: string;
  /** An example number, digits only */
  ex: string;
  /** Trunk prefix people dial before the number inside the country, such as "0" */
  np: string;
}

export const COUNTRIES: Country[] = DATA.map((row) => {
  const [iso, name, dial, len, tpl, ex, np] = row.split("|");
  const lens = len.split(",").map(Number);
  return { iso, name, dial, lens, min: lens[0], max: lens[lens.length - 1], tpl, ex, np };
});
export const BY_ISO = new Map(COUNTRIES.map((c) => [c.iso, c]));
const BY_DIAL = new Map<string, Country[]>();
for (const c of COUNTRIES) BY_DIAL.set(c.dial, [...(BY_DIAL.get(c.dial) ?? []), c]);

/** The flag as an emoji, from the two letters of the country code */
export const flagOf = (iso: string) => String.fromCodePoint(...[...iso.toUpperCase()].map((ch) => 127397 + ch.charCodeAt(0)));

/** Put digits into a template: "(###) ###" with 12345 gives "(123) 45". Separators appear only once a digit follows them. */
export function formatDigits(digits: string, tpl: string) {
  let out = "";
  let i = 0;
  for (const ch of tpl) {
    if (i >= digits.length) break;
    out += ch === "#" ? digits[i++] : ch;
  }
  return i < digits.length ? out + digits.slice(i) : out;
}

/** Index in `formatted` just after its n-th digit */
export function caretFor(formatted: string, n: number) {
  if (n <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (/\d/.test(formatted[i]) && ++seen === n) return i + 1;
  }
  return formatted.length;
}

/** Drop the trunk prefix from digits typed the way they are dialled inside the country (07911 becomes 7911) */
export function stripTrunk(digits: string, c: Country) {
  if (!c.np || !digits.startsWith(c.np)) return { digits, lead: 0 };
  // a "0" never starts a number itself. Other prefixes ("1", "8") can, so they only count when the number is longer than a
  // number in that country usually is, and still long enough without them.
  const rest = digits.length - c.np.length;
  if (c.np === "0" || (digits.length > c.ex.length && rest >= c.min)) return { digits: digits.slice(c.np.length), lead: c.np.length };
  return { digits, lead: 0 };
}

/** The country a calling code belongs to. `prefer` wins when it shares the code, otherwise the code's main country. */
export function findByDial(digits: string, prefer?: string) {
  for (let len = 3; len >= 1; len--) {
    const list = BY_DIAL.get(digits.slice(0, len));
    if (!list) continue;
    const country = list.find((c) => c.iso === prefer) ?? BY_ISO.get(MAIN[list[0].dial] ?? "") ?? list[0];
    return { country, rest: digits.slice(len) };
  }
  return null;
}

/** Read a number written with its country code, "+49 30 1234567" or "0049 30 1234567" */
export function parseE164(value: string, prefer?: string) {
  const digits = value.replace(/\D/g, "").replace(value.trim().startsWith("00") ? /^00/ : /^$/, "");
  const found = findByDial(digits, prefer);
  return found ? { country: found.country, digits: found.rest.slice(0, found.country.max) } : null;
}

export const toE164 = (c: Country, digits: string) => (digits ? `+${c.dial}${digits}` : "");
export const isPossible = (c: Country, digits: string) => c.lens.includes(digits.length);

/** "10", "7, 9 or 10" */
export const describeLengths = (c: Country) =>
  c.lens.length === 1 ? String(c.lens[0]) : `${c.lens.slice(0, -1).join(", ")} or ${c.lens[c.lens.length - 1]}`;

/** Whatever was typed or pasted into the number field, as a country and the digits of its number */
export function ingest(raw: string, current: Country) {
  const t = raw.trim();
  if (t.startsWith("+") || t.startsWith("00")) {
    const parsed = parseE164(t, current.iso);
    if (parsed) return { country: parsed.country, digits: stripTrunk(parsed.digits, parsed.country).digits, lead: 0, intl: true };
  }
  const all = raw.replace(/\D/g, "");
  const { digits, lead } = stripTrunk(all, current);
  return { country: current, digits: digits.slice(0, current.max), lead, intl: false };
}
// </core>

const RING = "focus-within:ring-2 focus-within:ring-indigo-400/70";

export function PhoneInput({
  value,
  defaultValue,
  onChange,
  defaultCountry = "US",
  preferred,
  placeholder,
  disabled,
  invalid,
  name,
  label = "Phone number",
  autoFocus,
  className,
}: PhoneInputProps) {
  const id = useId();
  const initial = useMemo(() => {
    const start = BY_ISO.get(defaultCountry.toUpperCase()) ?? BY_ISO.get("US")!;
    const seed = value ?? defaultValue;
    const parsed = seed ? parseE164(seed, start.iso) : null;
    return { iso: (parsed?.country ?? start).iso, digits: parsed?.digits ?? "" };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [state, setState] = useState(initial);
  const [touched, setTouched] = useState(false);
  const [open, setOpen] = useState(false);
  const lastEmitted = useRef(toE164(BY_ISO.get(initial.iso)!, initial.digits));
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const caret = useRef<number | null>(null);

  const country = BY_ISO.get(state.iso)!;
  const { digits } = state;
  const text = formatDigits(digits, country.tpl);
  const possible = isPossible(country, digits);
  const shownInvalid = invalid || (touched && digits.length > 0 && !possible);

  // a value that arrives from outside
  useEffect(() => {
    if (value === undefined || value === lastEmitted.current) return;
    lastEmitted.current = value;
    const parsed = value ? parseE164(value, state.iso) : null;
    setState((s) => (parsed ? { iso: parsed.country.iso, digits: parsed.digits } : { iso: s.iso, digits: "" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useLayoutEffect(() => {
    if (caret.current !== null && inputRef.current && document.activeElement === inputRef.current)
      inputRef.current.setSelectionRange(caret.current, caret.current);
    caret.current = null;
  });

  const emit = (c: Country, d: string) => {
    const v = toE164(c, d);
    lastEmitted.current = v;
    onChange?.(v, {
      country: c.iso,
      dial: c.dial,
      digits: d,
      possible: isPossible(c, d),
      international: d ? `+${c.dial} ${formatDigits(d, c.tpl)}` : "",
    });
  };

  const set = (c: Country, d: string) => {
    setState({ iso: c.iso, digits: d });
    emit(c, d);
  };

  const onInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    const before = el.value.slice(0, el.selectionStart ?? el.value.length).replace(/\D/g, "").length;
    const next = ingest(el.value, country);
    const shown = formatDigits(next.digits, next.country.tpl);
    caret.current = next.intl ? shown.length : caretFor(shown, Math.min(Math.max(0, before - next.lead), next.digits.length));
    set(next.country, next.digits);
    // nothing changed in the digits (a separator was deleted): React will not re-render, so move the caret ourselves
    if (next.country === country && next.digits === digits) {
      el.value = shown;
      el.setSelectionRange(caret.current, caret.current);
      caret.current = null;
    }
  };

  const pick = (c: Country) => {
    setOpen(false);
    set(c, digits.slice(0, c.max));
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  return (
    <div className={cn("w-full", className)}>
      <div
        className={cn(
          "flex h-11 items-stretch rounded-xl border bg-white text-zinc-900 transition-colors dark:bg-white/[0.04] dark:text-zinc-50",
          RING,
          shownInvalid ? "border-rose-400 dark:border-rose-400/70" : "border-zinc-200 dark:border-white/[0.1]",
          disabled && "pointer-events-none opacity-50",
        )}
      >
        <button
          ref={triggerRef}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={`Country: ${country.name}, +${country.dial}`}
          onClick={() => setOpen((o) => !o)}
          className="flex shrink-0 items-center gap-1.5 rounded-l-[11px] border-r border-zinc-200 pl-3 pr-2 outline-none transition-colors hover:bg-zinc-50 focus-visible:bg-zinc-100 dark:border-white/[0.08] dark:hover:bg-white/[0.05] dark:focus-visible:bg-white/[0.08]"
        >
          <span aria-hidden className="text-[18px] leading-none">
            {flagOf(country.iso)}
          </span>
          <ChevronDown
            aria-hidden
            className={cn("h-3.5 w-3.5 text-zinc-400 transition-transform motion-reduce:transition-none dark:text-zinc-500", open && "rotate-180")}
          />
        </button>
        <span aria-hidden className="flex select-none items-center pl-3 font-mono text-[14px] tabular-nums text-zinc-500 dark:text-zinc-400">
          +{country.dial}
        </span>
        <input
          ref={inputRef}
          id={id}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          autoFocus={autoFocus}
          disabled={disabled}
          aria-label={label}
          aria-invalid={shownInvalid || undefined}
          value={text}
          placeholder={placeholder ?? (country.ex ? formatDigits(country.ex, country.tpl) : "")}
          onChange={onInput}
          onBlur={() => setTouched(true)}
          className="min-w-0 flex-1 bg-transparent px-2.5 font-mono text-[14.5px] tabular-nums tracking-[0.01em] outline-none placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
        />
        <span aria-hidden className="flex w-9 items-center justify-center">
          {possible ? <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-300" /> : null}
        </span>
      </div>
      {name ? <input type="hidden" name={name} value={toE164(country, digits)} /> : null}
      <span className="sr-only" aria-live="polite">
        {touched && digits ? (possible ? "Number length looks right" : `${country.name} numbers have ${describeLengths(country)} digits`) : ""}
      </span>
      <CountryList
        open={open}
        anchor={triggerRef}
        current={country}
        preferred={preferred}
        onPick={pick}
        onClose={() => (setOpen(false), triggerRef.current?.focus())}
      />
    </div>
  );
}

function CountryList({
  open,
  anchor,
  current,
  preferred,
  onPick,
  onClose,
}: {
  open: boolean;
  anchor: React.RefObject<HTMLButtonElement | null>;
  current: Country;
  preferred?: string[];
  onPick: (c: Country) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<{ left: number; top: number; width: number; up: boolean } | null>(null);
  const [dark, setDark] = useState(false);
  const [mounted, setMounted] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const uid = useId();

  // the list as it opens: preferred countries first, then everything else in order
  const ordered = useMemo(() => {
    const first = (preferred ?? []).map((i) => BY_ISO.get(i.toUpperCase())).filter((c): c is Country => !!c);
    return { list: [...first, ...COUNTRIES.filter((c) => !first.includes(c))], split: first.length };
  }, [preferred]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ordered;
    const digits = q.replace(/\D/g, "");
    const byCode = (q.startsWith("+") || /^\d+$/.test(q)) && digits.length > 0;
    const list = COUNTRIES.filter((c) => c.name.toLowerCase().includes(q) || c.iso.toLowerCase() === q || (byCode && c.dial.startsWith(digits)));
    list.sort((a, b) => Number(!b.name.toLowerCase().startsWith(q)) - Number(!a.name.toLowerCase().startsWith(q)));
    return { list, split: 0 };
  }, [query, ordered]);

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = anchor.current?.getBoundingClientRect();
      if (!r) return;
      const width = Math.min(Math.max(r.width, 300), window.innerWidth - 16);
      const up = window.innerHeight - r.bottom < 340 && r.top > window.innerHeight - r.bottom;
      setPos({ left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)), top: up ? r.top - 6 : r.bottom + 6, width, up });
    };
    setDark(!!anchor.current?.closest(".dark"));
    place();
    setQuery("");
    setActive(
      Math.max(
        0,
        ordered.list.findIndex((c) => c.iso === current.iso),
      ),
    );
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!boxRef.current?.contains(t) && !anchor.current?.contains(t)) onClose();
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [open, anchor, onClose]);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active, open, pos]);

  const onKey = (e: React.KeyboardEvent) => {
    const n = items.list.length;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (n ? (a + 1) % n : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (n ? (a - 1 + n) % n : 0));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(Math.max(0, n - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (items.list[active]) onPick(items.list[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    } else if (e.key === "Tab") onClose();
  };

  // the server and the first client render draw nothing here, so hydration has nothing to disagree about
  if (!mounted) return null;
  return createPortal(
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && pos ? (
          <motion.div
            ref={boxRef}
            key="list"
            initial={{ opacity: 0, y: pos.up ? 4 : -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={{ type: "spring", stiffness: 520, damping: 36 }}
            style={{
              position: "fixed",
              left: pos.left,
              top: pos.up ? undefined : pos.top,
              bottom: pos.up ? window.innerHeight - pos.top : undefined,
              width: pos.width,
              zIndex: 70,
            }}
            className={cn(
              "overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl shadow-black/20 dark:border-white/[0.1] dark:bg-[#141418]",
              dark && "dark",
            )}
          >
            <div className="flex items-center gap-2 border-b border-zinc-200 px-3 dark:border-white/[0.08]">
              <Search aria-hidden className="h-4 w-4 shrink-0 text-zinc-400" />
              <input
                autoFocus
                role="combobox"
                aria-expanded
                aria-controls={`${uid}-list`}
                aria-activedescendant={items.list[active] ? `${uid}-${items.list[active].iso}` : undefined}
                aria-label="Search countries"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onKey}
                placeholder="Search a country or a code"
                className="h-11 min-w-0 flex-1 bg-transparent text-[14px] text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-zinc-50"
              />
            </div>
            <div
              ref={listRef}
              id={`${uid}-list`}
              role="listbox"
              aria-label="Countries"
              className="max-h-[260px] overflow-y-auto overscroll-contain p-1.5"
            >
              {items.list.length === 0 ? <p className="px-3 py-6 text-center text-[13px] text-zinc-500">No country matches</p> : null}
              {items.list.map((c, i) => (
                <React.Fragment key={c.iso}>
                  {items.split > 0 && i === items.split ? <div role="presentation" className="my-1 h-px bg-zinc-200 dark:bg-white/[0.08]" /> : null}
                  <div
                    id={`${uid}-${c.iso}`}
                    role="option"
                    data-i={i}
                    aria-selected={c.iso === current.iso}
                    onPointerMove={() => setActive(i)}
                    onClick={() => onPick(c)}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-[13.5px] text-zinc-800 dark:text-zinc-200",
                      i === active && "bg-zinc-100 dark:bg-white/[0.08]",
                    )}
                  >
                    <span aria-hidden className="w-6 text-center text-[17px] leading-none">
                      {flagOf(c.iso)}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{c.name}</span>
                    <span className="font-mono text-[12px] tabular-nums text-zinc-500">+{c.dial}</span>
                    <Check
                      aria-hidden
                      className={cn("h-3.5 w-3.5 text-indigo-500 dark:text-indigo-300", c.iso === current.iso ? "opacity-100" : "opacity-0")}
                    />
                  </div>
                </React.Fragment>
              ))}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </MotionConfig>,
    document.body,
  );
}
