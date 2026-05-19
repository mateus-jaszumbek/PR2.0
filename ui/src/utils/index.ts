import { PhoneNumberFormat } from 'google-libphonenumber';
import { t } from 'i18next';

import {
  ALLOWED_FILE_TYPES,
  MAXIMUM_FILE_SIZE_ALLOWED,
  ONE_DAY_IN_SECONDS,
} from '@/utils/constants';

export function formatPhoneNumber(phoneNumber: string, locale: string = 'BR') {
  try {
    const _phoneNumber = `${!phoneNumber.startsWith('+') ? '+' : ''}${phoneNumber}`;

    const phoneUtil =
      require('google-libphonenumber').PhoneNumberUtil.getInstance();

    const parsedNumber = phoneUtil.parse(_phoneNumber, locale);

    return phoneUtil.format(parsedNumber, PhoneNumberFormat.NATIONAL);
  } catch {
    return phoneNumber;
  }
}

export function stringToKebabCase(str: string) {
  return str.trim().replace(/ /g, '-').toLowerCase();
}

type ValidateFileOptions = {
  allowedTypes?: Record<string, string>;
  maxSize?: number;
};

const bytesToMegabytes = (bytes: number) => bytes / 1024 / 1024;

export function validateFile(file: File, options?: ValidateFileOptions) {
  const allowedTypes = options?.allowedTypes || ALLOWED_FILE_TYPES;

  if (!Object.values(allowedTypes).includes(file.type)) {
    // Get only the file extensions. Example: 'image/jpg' -> 'JPG'
    const formattedTypeNames = Object.keys(allowedTypes).join(', ');

    const message = t('Formato não suportado! (São permitidos: {{types}})', {
      types: formattedTypeNames,
    });

    throw Error(message);
  }

  const maxSize = options?.maxSize ?? MAXIMUM_FILE_SIZE_ALLOWED;

  if (file.size > maxSize) {
    const message = t(
      'Tamanho do arquivo excede o limite permitido ({{size}}MB)',
      { size: bytesToMegabytes(maxSize) },
    );

    throw Error(message);
  }

  return file;
}

export const dateZeroHour = (date?: Date) => {
  if (!date) date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
};

export function isAllowedNextURL(url: string) {
  const allowedURLs = [
    /\/validar-email\/\?otp_code=\d{6}$/, // /validar-email/?otp_code=123456
  ];

  return allowedURLs.some((regex) => regex.test(url));
}

export const calculateRemainingDays = (endDate: Date) => {
  const today = new Date();
  const end = new Date(endDate);
  const timeDiff = end.getTime() - today.getTime();
  const daysDiff = Math.ceil(timeDiff / (ONE_DAY_IN_SECONDS * 1_000));
  return daysDiff;
};

export const generateWhatsappURL = (phoneNumber: string, message?: string) => {
  let url = `https://wa.me/${phoneNumber}/`;
  if (message) url += `?text=${encodeURIComponent(message)}`;
  return url;
};

export function formatMicroCurrency(value: number, locale: string = 'pt-BR') {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'BRL',
  }).format(value / 1_000_000);
}

export function formatShortDate(date: string, locale: string = 'pt-BR') {
  return new Date(date).toLocaleDateString(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function getFileNameFromURL(url: string) {
  return url.split('/').pop();
}

/**
 * Parses a date string in the "YYYY-MM-DD" without timezone format and returns the corresponding Date object.
 *
 * @param dateString - A string representing a date in the "YYYY-MM-DD" format.
 */
export function parseLocalDate(dateString: string): Date | null {
  if (!dateString) return null;
  // YYYY-MM-DD format
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return null;

  const parts = dateString.split('-').map(Number);

  const isNotInteger = (number: number) => !Number.isInteger(number);
  const someIsNotInteger = parts.some(isNotInteger);
  if (someIsNotInteger) return null;

  const [year, month, day] = parts;

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}
