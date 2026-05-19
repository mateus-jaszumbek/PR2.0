export function downloadFile(
  file: ArrayBuffer | string,
  name: string,
  extension: string,
) {
  try {
    let objectURL;

    if (typeof file === 'string') {
      objectURL = file;
    } else {
      const blob = new Blob([file]);
      objectURL = URL.createObjectURL(blob);
    }

    const link = document.createElement('a');

    const formattedName = generateFileName(name, extension);

    link.href = objectURL;
    link.download = formattedName;

    document.body.appendChild(link);
    link.click();

    document.body.removeChild(link);
    URL.revokeObjectURL(objectURL);
  } catch {
    throw new Error('Ocorreu um erro ao baixar o arquivo.');
  }
}

const generateFileName = (name: string, extension: string) => {
  const now = new Date();
  const date = now.toISOString().split('T')[0];
  const time = now.toTimeString().split(' ')[0].replace(/:/g, '-');
  return `${name}_${date}_${time}.${extension}`;
};
