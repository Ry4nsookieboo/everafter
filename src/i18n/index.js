import en from './en.js';
import id from './id.js';

const dictionaries = {en, id};
const formats = {en: 'en-GB', id: 'id-ID'};
const preferenceKey = 'everafter-language';

export function createI18n(defaultLanguage = 'en') {
  const isSupported = language => Object.hasOwn(dictionaries, language);
  let saved;
  try {
    saved = globalThis.localStorage?.getItem(preferenceKey);
  } catch {}
  let language = isSupported(saved) ? saved : isSupported(defaultLanguage) ? defaultLanguage : 'en';
  const numberFormats = new Map();
  const dateFormats = new Map();

  return {
    get language() { return language; },
    setLanguage(next) {
      if (!isSupported(next) || next === language) return false;
      language = next;
      try {
        globalThis.localStorage?.setItem(preferenceKey, next);
      } catch {}
      return true;
    },
    t(key, values = {}) {
      const local = dictionaries[language];
      const message = Object.hasOwn(local, key) ? local[key] : Object.hasOwn(en, key) ? en[key] : '';
      return message.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
    },
    content(value) {
      if (typeof value === 'string') return value;
      const options = [value?.[language], value?.en, value?.id];
      return options.find(text => typeof text === 'string' && text.trim()) ?? '';
    },
    date(value, timeZone, withWeekday = false) {
      const date = new Date(value ?? NaN);
      if (Number.isNaN(date.getTime())) return '';
      const key = [language, timeZone, withWeekday].join('|');
      if (!dateFormats.has(key)) {
        const options = {day: 'numeric', month: 'long', year: 'numeric'};
        if (withWeekday) options.weekday = 'long';
        let formatter;
        try {
          formatter = new Intl.DateTimeFormat(formats[language], {...options, timeZone: timeZone || 'UTC'});
        } catch (error) {
          if (!(error instanceof RangeError)) throw error;
          formatter = new Intl.DateTimeFormat(formats[language], {...options, timeZone: 'UTC'});
        }
        dateFormats.set(key, formatter);
      }
      return dateFormats.get(key).format(date);
    },
    number(value, minimumIntegerDigits = 1) {
      const key = language + minimumIntegerDigits;
      if (!numberFormats.has(key)) {
        numberFormats.set(key, new Intl.NumberFormat(formats[language], {minimumIntegerDigits}));
      }
      return numberFormats.get(key).format(value);
    },
    join(items) {
      return new Intl.ListFormat(formats[language], {type: 'conjunction'}).format(items);
    }
  };
}
