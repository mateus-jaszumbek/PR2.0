import { useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import * as htmlToImage from 'html-to-image';

import { Toast } from '@/lib/Toast';
import { downloadFile } from '@/utils/dom';
import { handleErrorAsync } from '@/utils/handlers';

type DownloadOptions = { fileName: string; type?: 'png' | 'jpeg' | 'svg' };
type DownloadAsImageOptions = {
  hideClass?: string;
  width?: string;
  height?: string;
  bgColor?: string;
};

export function useDownloadAsImage<T extends HTMLElement>(
  hookOpts?: DownloadAsImageOptions,
) {
  const {
    hideClass = 'hide-on-export',
    height,
    width,
    bgColor,
  } = hookOpts ?? {};
  const { t } = useTranslation();
  const ref = useRef<T | null>(null);

  const hideElements = useCallback((elements: NodeListOf<HTMLElement>) => {
    elements.forEach((el) => {
      el.style.display = 'none';
    });
  }, []);

  const getDataURL = useCallback(
    async (element: HTMLElement, type: 'png' | 'jpeg' | 'svg') => {
      try {
        element.style.border = 'none';

        const options = {
          cacheBust: true,
          quality: 0.95,
          backgroundColor: bgColor || '#ffffff',
        };

        switch (type) {
          case 'png':
            return await htmlToImage.toPng(element, options);
          case 'jpeg':
            return await htmlToImage.toJpeg(element, options);
          case 'svg':
            return await htmlToImage.toSvg(element, options);
        }
      } catch {
        throw Error(t('Ocorreu um erro ao fazer download do arquivo.'));
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const download = useCallback(async (opts: DownloadOptions) => {
    if (!ref.current) return;

    const { fileName, type = 'png' } = opts;
    const elementClone = ref.current.cloneNode(true) as HTMLElement;

    if (height) elementClone.style.height = height;
    if (width) elementClone.style.width = width;

    const toHideElements = elementClone.querySelectorAll<HTMLElement>(
      `.${hideClass}`,
    );

    hideElements(toHideElements);
    document.body.appendChild(elementClone);
    const [, error] = await handleErrorAsync(async () => {
      const dataURL = await getDataURL(elementClone, type);
      downloadFile(dataURL, fileName, type);
    }).finally(() => {
      document.body.removeChild(elementClone);
    });

    if (error) {
      Toast('error', error.message);
      return;
    }

    Toast('success', t('O arquivo foi baixado com sucesso!'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { ref, download };
}
