const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

const COMMON_PERSIAN_NAMES: Record<string, string> = {
  مهدی: 'mahdi',
  مهدیه: 'mahdieh',
  خسرو: 'khosro',
  محمد: 'mohammad',
  علی: 'ali',
  رضا: 'reza',
  حسین: 'hosein',
  حسن: 'hasan',
  امیر: 'amir',
  امیرحسین: 'amirhosein',
  امیرعلی: 'amirali',
  سارا: 'sara',
  مریم: 'maryam',
  نگین: 'negin',
  نازنین: 'nazanin',
  آرش: 'arash',
  آرمان: 'arman',
  پرهام: 'parham',
  پویا: 'pouya',
  کیان: 'kian',
  دارا: 'dara',
  داریوش: 'daryoush',
  سهراب: 'sohrab',
  نیما: 'nima',
  بابک: 'babak',
  فرهاد: 'farhad',
  بهرام: 'bahram',
  شهاب: 'shahab',
  شایان: 'shayan',
  سینا: 'sina',
  سپهر: 'sepehr',
  سروش: 'soroush',
  کسری: 'kasra',
  کامران: 'kamran',
  یاشار: 'yashar',
  فاطمه: 'fatemeh',
  زهرا: 'zahra',
  مهسا: 'mahsa',
  یلدا: 'yalda',
  هستی: 'hasti',
  نوید: 'navid',
  ماهان: 'mahan',
  رادین: 'radin',
  آوا: 'ava',
  بهار: 'bahar',
  پریسا: 'parisa',
  ترانه: 'taraneh',
  تینا: 'tina',
  سامان: 'saman',
  عرفان: 'erfan',
  ایمان: 'iman',
  یاسین: 'yasin',
  طاها: 'taha',
  داوود: 'davood',
  سعید: 'saeed',
  مسعود: 'masoud',
  محسن: 'mohsen',
  وحید: 'vahid',
  حمید: 'hamid',
  جواد: 'javad',
  مصطفی: 'mostafa',
  مرتضی: 'morteza',
  مجتبی: 'mojtaba',
  فرید: 'farid',
  شیرین: 'shirin',
  الهام: 'elham',
  آزاده: 'azadeh',
  لیلا: 'leila',
  مینا: 'mina',
  نرگس: 'narges',
  رها: 'raha',
  پژوهشگر: 'researcher',
  تحلیلگر: 'analyst',
  مهمان: 'guest',
};

const CHAR_MAP: Record<string, string> = {
  آ: 'a',
  ا: 'a',
  أ: 'a',
  إ: 'e',
  ء: '',
  ئ: 'y',
  ؤ: 'o',
  ب: 'b',
  پ: 'p',
  ت: 't',
  ث: 's',
  ج: 'j',
  چ: 'ch',
  ح: 'h',
  خ: 'kh',
  د: 'd',
  ذ: 'z',
  ر: 'r',
  ز: 'z',
  ژ: 'zh',
  س: 's',
  ش: 'sh',
  ص: 's',
  ض: 'z',
  ط: 't',
  ظ: 'z',
  ع: 'a',
  غ: 'gh',
  ف: 'f',
  ق: 'gh',
  ک: 'k',
  ك: 'k',
  گ: 'g',
  ل: 'l',
  م: 'm',
  ن: 'n',
  و: 'o',
  ه: 'h',
  ة: 'h',
  ی: 'i',
  ي: 'i',
  ى: 'a',
};

const RESERVED_USERNAMES = new Set([
  'admin',
  'superadmin',
  'api',
  'home',
  'explore',
  'myworld',
  'network',
  'topics',
  'profile',
  'settings',
  'darticle',
  'system',
  'root',
  'support',
]);

export function normalizeDigits(str: string): string {
  return str
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
}

/**
 * Deterministic Persian-to-English alphanumeric transliterator for @username suggestions.
 * Produces clean lowercase English letters/digits suitable for 3-15 char usernames.
 */
export function transliteratePersianToEnglish(input: string): string {
  const cleaned = normalizeDigits(input || '')
    .replace(/[\u064B-\u065F\u0670]/g, '') // strip Arabic/Persian diacritics
    .replace(/\u200c/g, ' ')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .trim();

  if (!cleaned) return '';

  const tokens = cleaned.split(/[\s._-]+/).filter(Boolean);
  const outParts: string[] = [];

  for (const token of tokens) {
    const exact = COMMON_PERSIAN_NAMES[token];
    if (exact) {
      outParts.push(exact);
      continue;
    }
    let built = '';
    const chars = Array.from(token);
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (/[a-zA-Z0-9]/.test(ch)) {
        built += ch.toLowerCase();
      } else if (ch === 'و' && i === 0) {
        built += 'v';
      } else if (ch === 'ی' && i === 0) {
        built += 'y';
      } else if (ch === 'ه' && i === chars.length - 1 && chars.length > 2) {
        built += 'eh';
      } else if (CHAR_MAP[ch] !== undefined) {
        built += CHAR_MAP[ch];
      }
    }
    if (built) outParts.push(built);
  }

  return outParts.join('').replace(/[^a-z0-9]/g, '');
}

export interface UsernameValidationResult {
  valid: boolean;
  normalized: string;
  errorFa: string | null;
}

export function validateUsername(raw: string): UsernameValidationResult {
  const trimmed = (raw || '').trim().replace(/^@+/, '');
  if (!trimmed) {
    return { valid: false, normalized: '', errorFa: 'نام کاربری نمی‌تواند خالی باشد.' };
  }
  if (/\s/.test(trimmed)) {
    return { valid: false, normalized: '', errorFa: 'نام کاربری نباید شامل فاصله باشد.' };
  }
  if (!/^[a-zA-Z0-9]+$/.test(trimmed)) {
    return {
      valid: false,
      normalized: '',
      errorFa: 'نام کاربری فقط می‌تواند شامل حروف انگلیسی و اعداد (بدون خط تیره یا علامت) باشد.',
    };
  }
  if (trimmed.length < 3 || trimmed.length > 15) {
    return {
      valid: false,
      normalized: '',
      errorFa: 'طول نام کاربری باید بین ۳ تا ۱۵ کاراکتر باشد.',
    };
  }
  const lower = trimmed.toLowerCase();
  if (RESERVED_USERNAMES.has(lower)) {
    return {
      valid: false,
      normalized: '',
      errorFa: 'این نام کاربری رزرو شده است؛ لطفاً نام دیگری انتخاب کنید.',
    };
  }
  return { valid: true, normalized: trimmed, errorFa: null };
}

/**
 * Generates collision-resistant 3..15 alphanumeric username candidate via Persian transliteration
 * or fallback seed, with deterministic random suffix support for the Dice button.
 */
export function generateDiceUsername(
  seedText: string,
  isTaken: (candidateLower: string) => boolean,
  randomFn: () => number = Math.random
): string {
  const transliterated = transliteratePersianToEnglish(seedText);
  let base = transliterated.replace(/[^a-z0-9]/g, '').toLowerCase();
  if (base.length < 3) {
    base = `darticle${base}`;
  }
  const safeBase = base.slice(0, 11); // leave room for up to 4 suffix digits within 15 chars

  if (safeBase.length >= 3 && !RESERVED_USERNAMES.has(safeBase) && !isTaken(safeBase)) {
    return safeBase;
  }

  // Try crisp memorable suffix variations first
  const suffixes = ['ai', 'vc', 'fa', 'lab', 'hub'];
  for (const sfx of suffixes) {
    const cand = `${base.slice(0, 15 - sfx.length)}${sfx}`;
    if (cand.length >= 3 && !RESERVED_USERNAMES.has(cand) && !isTaken(cand)) {
      return cand;
    }
  }

  for (let attempt = 0; attempt < 40; attempt++) {
    const num = Math.floor(10 + randomFn() * 9890);
    const numStr = String(num);
    const prefix = safeBase.slice(0, Math.max(3, 15 - numStr.length));
    const cand = `${prefix}${numStr}`.slice(0, 15);
    if (cand.length >= 3 && !RESERVED_USERNAMES.has(cand) && !isTaken(cand)) {
      return cand;
    }
  }

  const fallbackDigits = String(Math.floor(100000 + randomFn() * 899999));
  return `${safeBase.slice(0, 9)}${fallbackDigits}`.slice(0, 15);
}
