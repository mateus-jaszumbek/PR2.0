const fs = require('fs');
const path = require('path');

const localesDir = path.resolve(__dirname, '../locales');
const languages = ['en', 'es', 'pt'];

async function convertPoToJson() {
  const { gettextToI18next } = await import('i18next-conv');

  languages.forEach((lng) => {
    const poFilePath = path.join(localesDir, lng, 'translation.po');
    const jsonFilePath = path.join(localesDir, lng, 'translation.json');

    const po = fs.readFileSync(poFilePath, 'utf-8');

    gettextToI18next(lng, po, { quiet: true })
      .then((json) => {
        fs.writeFileSync(
          jsonFilePath,
          JSON.stringify(JSON.parse(json), null, 2),
        );
        console.log(`Converted ${poFilePath} to ${jsonFilePath}`);
      })
      .catch((err) => {
        console.error(`Error converting ${poFilePath} to JSON:`, err);
      });
  });
}

convertPoToJson();
