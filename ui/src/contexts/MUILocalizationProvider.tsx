import * as dateFnsLocales from 'date-fns/locale';

import { useAuth } from '@/contexts/AuthContext';
import { LocalizationProvider, PickersLocaleText } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFnsV3';
import * as locales from '@mui/x-date-pickers/locales';

interface IMUILocalizationProviderProps {
  children: React.ReactNode;
}

type LocaleKey = keyof typeof locales;
type LocaleAdapterKey = keyof typeof dateFnsLocales;

const getLocaleAdapter = (language: string) => {
  const fallbackAdapters = { en: dateFnsLocales.enUS };

  const [languageCode, countryCode] = language.split(/[-_]/g);
  const locale = `${languageCode}${countryCode?.toUpperCase()}`;

  if (Object.hasOwn(dateFnsLocales, locale)) {
    return dateFnsLocales[locale as LocaleAdapterKey];
  }
  if (Object.hasOwn(dateFnsLocales, languageCode)) {
    return dateFnsLocales[languageCode as LocaleAdapterKey];
  }
  if (Object.hasOwn(fallbackAdapters, languageCode)) {
    return fallbackAdapters[languageCode as keyof typeof fallbackAdapters];
  }

  return dateFnsLocales.ptBR;
};

function getLocaleText(language: string): Partial<PickersLocaleText<Date>> {
  const fallbackLocale = {
    en: locales.enUS.components.MuiLocalizationProvider.defaultProps.localeText,
  };

  const [languageCode, countryCode] = language.split(/[-_]/g);
  const localeCode = `${languageCode}${countryCode?.toUpperCase() || ''}`;

  const resolveLocaleText = (key: string) => {
    const locale = locales[key as LocaleKey];
    if (!locale || !('components' in locale)) return null;
    return locale.components.MuiLocalizationProvider.defaultProps.localeText;
  };

  const localeText =
    resolveLocaleText(localeCode) ??
    resolveLocaleText(languageCode) ??
    fallbackLocale[languageCode as keyof typeof fallbackLocale] ??
    locales.ptBR.components.MuiLocalizationProvider.defaultProps.localeText;

  const defaultTextFormatters: Partial<PickersLocaleText<Date>> = {
    fieldDayPlaceholder: ({ format }) => format.toLowerCase(),
    fieldMonthPlaceholder: ({ format }) => format.toLowerCase(),
    fieldYearPlaceholder:
      localeCode === 'ptBR'
        ? ({ digitAmount }) => 'a'.repeat(digitAmount)
        : ({ format }) => format.toLowerCase(),
  };

  return { ...localeText, ...defaultTextFormatters };
}

const MUILocalizationProvider = (props: IMUILocalizationProviderProps) => {
  const { children } = props;
  const { user } = useAuth();
  const language = user?.language_preference || navigator.language;

  const adapterLocale = getLocaleAdapter(language);
  const localeText = getLocaleText(language);

  return (
    <LocalizationProvider
      dateAdapter={AdapterDateFns}
      adapterLocale={adapterLocale}
      localeText={localeText}
    >
      {children}
    </LocalizationProvider>
  );
};

export { MUILocalizationProvider };
