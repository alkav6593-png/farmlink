import { LANGUAGES, useLang } from '../i18n/LanguageContext';

// Drop-down that changes the language of the whole website
function LanguageSwitcher() {
  const { lang, setLang, t } = useLang();
  return (
    <select
      className="lang-select"
      value={lang}
      onChange={(e) => setLang(e.target.value)}
      aria-label={t('nav.language')}
      title={t('nav.language')}
    >
      {LANGUAGES.map((l) => (
        <option key={l.code} value={l.code}>{l.label}</option>
      ))}
    </select>
  );
}

export default LanguageSwitcher;
