import { getLanguage, isLanguage, LANGUAGES, setLanguage, t } from '../i18n/index.ts';

export default function LanguageSelect() {
  return (
    <select
      aria-label={t('app.language')}
      value={getLanguage()}
      onChange={(event) => {
        if (isLanguage(event.target.value)) setLanguage(event.target.value);
      }}
      className="cursor-pointer rounded border border-snow/20 bg-night-950 px-2 py-1 text-body text-snow/60 hover:text-snow focus-visible:ring-2 focus-visible:ring-frost-400 focus-visible:outline-none"
    >
      {Object.entries(LANGUAGES).map(([id, name]) => (
        <option key={id} value={id} lang={id}>
          {name}
        </option>
      ))}
    </select>
  );
}
