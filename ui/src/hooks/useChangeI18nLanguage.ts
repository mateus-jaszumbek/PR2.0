'use client';
import { useCallback, useLayoutEffect } from 'react';

import i18n from '@/i18n';

function getOnlyLanguage(language: string) {
  return language.split(/[-_]/)[0].toLowerCase();
}

const useChangeI18nLanguage = (initialLanguage?: string) => {
  const changeLanguage = useCallback((language: string) => {
    if (!i18n.options.supportedLngs) return;

    const isSupportedLanguage = i18n.options.supportedLngs.some(
      (supportedLng) =>
        getOnlyLanguage(supportedLng) === getOnlyLanguage(language),
    );

    if (!isSupportedLanguage) return;

    i18n.changeLanguage(language);
  }, []);

  useLayoutEffect(() => {
    if (initialLanguage) {
      changeLanguage(initialLanguage);
    }

    const handleLanguageChange = (language: string) => {
      document.documentElement.lang = language;
    };

    i18n.on('languageChanged', handleLanguageChange);

    return () => {
      i18n.off('languageChanged', handleLanguageChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return changeLanguage;
};

export { useChangeI18nLanguage };
