const fs = require('fs');
const path = require('path');

const localesDir = path.resolve(__dirname, '../locales');
const languages = ['en', 'es', 'pt'];

(async () => {
  const i18nextConv = await import('i18next-conv');

  languages.forEach((lng) => {
    const jsonFilePath = path.join(localesDir, lng, 'translation.json');
    const poFilePath = path.join(localesDir, lng, 'translation.po');

    if (!fs.existsSync(jsonFilePath)) {
      console.error(`File not found: ${jsonFilePath}`);
      return;
    }

    const json = fs.readFileSync(jsonFilePath, 'utf-8');

    i18nextConv
      .i18nextToPo(lng, JSON.parse(json), { quiet: true })
      .then((po) => {
        fs.writeFileSync(poFilePath, po);
        console.log(`Converted ${jsonFilePath} to ${poFilePath}`);
      })
      .catch((err) => {
        console.error(`Error converting ${jsonFilePath} to PO:`, err);
      });
  });
})();
