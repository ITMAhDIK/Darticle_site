import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateDiceUsername,
  transliteratePersianToEnglish,
  validateUsername,
} from './transliteration';

describe('Persian-to-English Username Transliteration & Validation', () => {
  it('transliterates common Persian names accurately', () => {
    assert.equal(transliteratePersianToEnglish('مهدی'), 'mahdi');
    assert.equal(transliteratePersianToEnglish('خسرو'), 'khosro');
    assert.equal(transliteratePersianToEnglish('محمد علی'), 'mohammadali');
    assert.equal(transliteratePersianToEnglish('سارا'), 'sara');
  });

  it('transliterates mixed Persian/English strings and strips ZWNJ/diacritics', () => {
    assert.equal(transliteratePersianToEnglish('امیر\u200cحسین 2026'), 'amirhosein2026');
    assert.equal(transliteratePersianToEnglish('پژوهشگر ۲۰۲۵'), 'researcher2025');
  });

  it('validates strict 3-15 English alphanumeric rule without spaces or symbols', () => {
    assert.equal(validateUsername('mahdi').valid, true);
    assert.equal(validateUsername('Mahdi2026').valid, true);
    assert.equal(validateUsername('ab').valid, false);
    assert.equal(validateUsername('mahdi_karimi').valid, false);
    assert.equal(validateUsername('mahdi karimi').valid, false);
    assert.equal(validateUsername('abcdefghijklmnop').valid, false); // 16 chars
    assert.equal(validateUsername('admin').valid, false); // reserved
  });

  it('generates collision-resistant Dice usernames when base username is taken', () => {
    const taken = new Set(['mahdi', 'mahdiai', 'mahdivc', 'mahdifa', 'mahdilab', 'mahdihub']);
    const generated = generateDiceUsername('مهدی', (c) => taken.has(c.toLowerCase()), () => 0.42);
    assert.ok(generated.startsWith('mahdi'));
    assert.equal(taken.has(generated.toLowerCase()), false);
    assert.equal(validateUsername(generated).valid, true);
  });
});
