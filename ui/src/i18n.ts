import { initReactI18next } from 'react-i18next';

import i18n from 'i18next';
import resourcesToBackend from 'i18next-resources-to-backend';

import { SUPPORTED_LANGUAGES, FALLBACK_LANGUAGE } from '@/utils/constants';

function loadResources(language: string, namespace: string) {
  return import(`../locales/${language}/${namespace}.json`);
}

i18n
  .use(resourcesToBackend(loadResources))
  .use(initReactI18next)
  .init({
    debug: process.env.NEXT_PUBLIC_ENVIRONMENT === 'local',
    supportedLngs: SUPPORTED_LANGUAGES,
    ns: 'translation',
    defaultNS: 'translation',
    fallbackLng: FALLBACK_LANGUAGE,
    load: 'all',
    interpolation: { escapeValue: false },
    nonExplicitSupportedLngs: true,
  });

const t = i18n.t.bind(i18n);

export default i18n;
export { t };
