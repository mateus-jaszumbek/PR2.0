const typescriptTransform = require('i18next-scanner-typescript');
const defaultLng = 'pt';

module.exports = {
  input: ['src/**/*.{js,jsx,ts,tsx}', '!locales/**'],
  output: './',
  options: {
    debug: true,
    func: {
      list: ['i18next.t', 'i18n.t', 't'],
      extensions: ['.js', '.jsx'],
    },
    trans: {
      component: 'Trans',
      extensions: ['.js', '.jsx'],
      fallbackKey: (ns, value) => value,
    },
    lngs: ['en', 'es', 'pt'],
    ns: ['translation'],
    defaultLng,
    defaultNs: 'translation',
    removeUnusedKeys: true,
    defaultValue: (lng, ns, key) => {
      if (lng.includes(defaultLng)) {
        return key.replace(/_(one|two|few|other)$/, '');
      }
      return '';
    },
    resource: {
      loadPath: 'locales/{{lng}}/{{ns}}.json',
      savePath: 'locales/{{lng}}/{{ns}}.json',
      jsonIndent: 2,
      lineEnding: '\n',
    },
    keySeparator: false,
    nsSeparator: false,
    plural: function (lng, ns, key, options) {
      return options.plural;
    },
  },
  transform: typescriptTransform(
    { extensions: ['.ts', '.tsx'], tsOptions: { target: 'es2017' } },
    customTransform,
  ),
};

function customTransform(outputText, file, enc, done) {
  const parser = this.parser;

  parser.parseTransFromString(outputText);
  parser.parseFuncFromString(outputText, (key, options) => {
    if (!options) options = {};

    const hasCount = 'count' in options;
    const isOrdinal = hasOrdinalFlagInCall(key, outputText);

    if (hasCount && isOrdinal) {
      const ordinalSuffixes = ['one', 'two', 'few', 'other'];

      ordinalSuffixes.forEach((suffix) => {
        parser.set(`${key}_${suffix}`, { ...options, plural: false });
      });
    } else {
      parser.set(key, { ...options, plural: true });
    }
  });

  done();
}

function hasOrdinalFlagInCall(key, outputText) {
  const safeKey = key.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');

  const callRegex = new RegExp(
    `\\b(?:i18next\\.t|i18n\\.t|t)\\(\\s*['"\`]${safeKey}['"\`]\\s*,\\s*\\{([\\s\\S]*?)\\}\\s*\\)`,
  );

  const match = outputText.match(callRegex);
  const optionsContent = match ? match[1] : '';
  return /\bordinal\s*:\s*true\b/.test(optionsContent);
}
