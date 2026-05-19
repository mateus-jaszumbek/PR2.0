const reactI18next = require('react-i18next');

module.exports = {
  ...reactI18next,
  useTranslation: () => {
    return {
      t: (key: string): string => key,
      i18n: {
        changeLanguage: (): Promise<void> => new Promise<void>(() => {}),
      },
    };
  },
  Trans: ({ children }: { children: React.ReactNode }) => children,
  Translation: ({
    children,
  }: {
    children: (props: { t: (key: string) => string }) => React.ReactNode;
  }) => children({ t: (key: string) => key }),
};
