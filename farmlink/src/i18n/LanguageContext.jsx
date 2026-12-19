import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import en from './en';
import hi from './hi';
import mr from './mr';
import gu from './gu';
import pa from './pa';
import bn from './bn';
import te from './te';
import kn from './kn';

// To add a language: copy en.js, translate the values, import it here and add one line below.
export const LANGUAGES = [
  { code: 'en', label: 'English', locale: 'en-IN', words: en },
  { code: 'hi', label: 'हिन्दी', locale: 'hi-IN', words: hi },
  { code: 'mr', label: 'मराठी', locale: 'mr-IN', words: mr },
  { code: 'gu', label: 'ગુજરાતી', locale: 'gu-IN', words: gu },
  { code: 'pa', label: 'ਪੰਜਾਬੀ', locale: 'pa-IN', words: pa },
  { code: 'bn', label: 'বাংলা', locale: 'bn-IN', words: bn },
  { code: 'te', label: 'తెలుగు', locale: 'te-IN', words: te },
  { code: 'kn', label: 'ಕನ್ನಡ', locale: 'kn-IN', words: kn },
];

const KEY = 'farmlinkLang';
const LanguageContext = createContext(null);

function firstLanguage() {
  try {
    const saved = localStorage.getItem(KEY);
    if (LANGUAGES.some((l) => l.code === saved)) return saved;
  } catch { /* storage blocked: use English */ }
  return 'en';
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(firstLanguage);
  const current = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((code) => {
    setLangState(code);
    try { localStorage.setItem(KEY, code); } catch { /* ignore */ }
  }, []);

  const value = useMemo(() => {
    const words = current.words;
    // t('key') or t('key', { n: 5 }) replaces {n} in the text. Missing words fall back to English.
    const t = (key, vars) => {
      let text = words[key] ?? en[key] ?? key;
      if (vars) text = text.replace(/\{(\w+)\}/g, (m, name) => (name in vars ? vars[name] : m));
      return text;
    };
    // Names that come from the database are translated when we know them, else shown as typed
    const lookup = (prefix, value, lower) => {
      const k = prefix + (lower ? String(value).trim().toLowerCase() : value);
      return words[k] ?? en[k] ?? value;
    };
    return {
      lang,
      setLang,
      locale: current.locale + '-u-nu-latn', // keeps 0-9 digits in every language
      t,
      tCrop: (name) => lookup('crop.', name, true),
      tCat: (cat) => lookup('cat.', cat, false),
      tStatus: (s) => lookup('st.', s, true),
      tRole: (r) => lookup('role.', r, true),
    };
  }, [lang, current, setLang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLang() {
  return useContext(LanguageContext);
}
