// Arabic numerals for the Numbers tab when Arabic is active (ArabicNumbers.jsx).
//
// The digits most of the Arab world uses (Egypt, the Levant, the Gulf, Iraq,
// Sudan) are the Eastern Arabic digits ٠ ١ ٢ ٣ ٤ ٥ ٦ ٧ ٨ ٩. They work exactly
// like 0-9 (same place value), and numbers are written left to right even in
// right-to-left text: ٢٥ is 25. Morocco, Algeria and Tunisia mostly use 0-9.
//
// Words are MSA, fully vowelled, said without case endings (pausal: ة is "a").
// Tens are given in their dictionary form (-oon); in everyday speech, and in
// most phrases, they're said with -een (عِشْرِين, 3ishreen). Needs review.

export const ARABIC_DIGITS = [
  { value: 0, symbol: '٠', word: 'صِفْر',     rom: 'Sifr' },
  { value: 1, symbol: '١', word: 'وَاحِد',    rom: 'waaHid' },
  { value: 2, symbol: '٢', word: 'اِثْنَان',  rom: 'ithnaan' },
  { value: 3, symbol: '٣', word: 'ثَلَاثَة',  rom: 'thalaatha' },
  { value: 4, symbol: '٤', word: 'أَرْبَعَة', rom: 'arba3a' },
  { value: 5, symbol: '٥', word: 'خَمْسَة',   rom: 'khamsa' },
  { value: 6, symbol: '٦', word: 'سِتَّة',    rom: 'sitta' },
  { value: 7, symbol: '٧', word: 'سَبْعَة',   rom: 'sab3a' },
  { value: 8, symbol: '٨', word: 'ثَمَانِيَة', rom: 'thamaaniya' },
  { value: 9, symbol: '٩', word: 'تِسْعَة',   rom: 'tis3a' },
];

export const ARABIC_TENS = [
  { value: 10, word: 'عَشَرَة',   rom: '3ashara' },
  { value: 20, word: 'عِشْرُون',  rom: '3ishroon' },
  { value: 30, word: 'ثَلَاثُون', rom: 'thalaathoon' },
  { value: 40, word: 'أَرْبَعُون', rom: 'arba3oon' },
  { value: 50, word: 'خَمْسُون',  rom: 'khamsoon' },
  { value: 60, word: 'سِتُّون',   rom: 'sittoon' },
  { value: 70, word: 'سَبْعُون',  rom: 'sab3oon' },
  { value: 80, word: 'ثَمَانُون', rom: 'thamaanoon' },
  { value: 90, word: 'تِسْعُون',  rom: 'tis3oon' },
];

export const ARABIC_BIG = [
  { value: 100,  word: 'مِئَة', rom: "mi'a" },
  { value: 1000, word: 'أَلْف', rom: 'alf' },
];

const EASTERN = '٠١٢٣٤٥٦٧٨٩';

/** 47 → '٤٧' (digits stay in left-to-right order, like 0-9). */
export function toArabicDigits(n) {
  return String(n).replace(/[0-9]/g, d => EASTERN[d]);
}

/** Progress key for a digit, kept apart from Ethiopic numeral keys (1, 2, ...). */
export const digitKey = d => `ar-${d}`;
