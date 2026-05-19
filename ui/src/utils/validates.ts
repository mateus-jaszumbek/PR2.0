import { IUser } from '@/types/api/users';

export function validateCpf(cpf: string) {
  if (!cpf) return false;
  if (cpf.length > 14) return false;

  const _cpf = cpf.replace(/\D/g, '');

  let isRepeated = true;
  for (let index = 1; index < _cpf.length; index++) {
    if (_cpf.charAt(0) !== _cpf.charAt(index)) {
      isRepeated = false;
      break;
    }
  }
  if (isRepeated) {
    return false;
  }
  if (!_cpf || _cpf.length === 0) return false;
  if (_cpf.length !== 11 || _cpf === '00000000000') return false;
  let a = 0;
  for (let i = 1; i <= 9; i++)
    a = a + parseInt(_cpf.substring(i - 1, i)) * (11 - i);
  let b = (a * 10) % 11;
  if (b === 10 || b === 11) b = 0;
  if (b !== parseInt(_cpf.substring(9, 10))) return false;
  a = 0;
  for (let i = 1; i <= 10; i++)
    a = a + parseInt(_cpf.substring(i - 1, i)) * (12 - i);
  b = (a * 10) % 11;
  if (b === 10 || b === 11) b = 0;
  if (b !== parseInt(_cpf.substring(10, 11))) return false;
  if (typeof _cpf !== 'string' && typeof _cpf !== 'number') {
    return false;
  }
  return true;
}

export function validateCnpj(cnpj: string | string[]) {
  if (!cnpj) return false;
  const isString = typeof cnpj === 'string';
  const validTypes = isString || Number.isInteger(cnpj) || Array.isArray(cnpj);
  if (!validTypes) return false;
  if (isString) {
    if (cnpj.length > 18) return false;
    const digitsOnly = /^\d{14}$/.test(cnpj);
    const validFormat = /^\d{2}.\d{3}.\d{3}\/\d{4}-\d{2}$/.test(cnpj);
    if (digitsOnly || validFormat) true;
    else return false;
  }
  const match = cnpj.toString().match(/\d/g);
  const numbers = Array.isArray(match) ? match.map(Number) : [];
  if (numbers.length !== 14) return false;
  const items = [...new Set(numbers)];
  if (items.length === 1) return false;
  const calc = (x: number) => {
    const slice = numbers.slice(0, x);
    let factor = x - 7;
    let sum = 0;
    for (let i = x; i >= 1; i--) {
      const n = slice[x - i];
      sum += n * factor--;
      if (factor < 2) factor = 9;
    }
    const result = 11 - (sum % 11);
    return result > 9 ? 0 : result;
  };
  const digits = numbers.slice(12);
  const digit0 = calc(12);
  if (digit0 !== digits[0]) return false;
  const digit1 = calc(13);
  return digit1 === digits[1];
}

export async function validatePhone(phone?: string) {
  if (!phone) return false;

  try {
    const phoneUtil = (
      await import('google-libphonenumber')
    ).PhoneNumberUtil.getInstance();

    const number = phoneUtil.parseAndKeepRawInput(phone);

    return phoneUtil.isValidNumber(number);
  } catch {
    return false;
  }
}

export async function validateZipcode(zipcode?: string) {
  if (!zipcode) return false;

  const cepRegex = /^[0-9]{5}[0-9]{3}$/;
  return cepRegex.test(zipcode.replace(/\D/, ''));
}

export function validateWhatsappSendingQuotaLimited(user: IUser) {
  const isWhatsappSendingQuotaLimited =
    user?.membership.company.subscriptions[0].is_whatsapp_sending_quota_limited;

  return isWhatsappSendingQuotaLimited;
}

export function validateEmailSendingQuotaLimited(user: IUser) {
  const isEmailSendingQuotaLimited =
    user?.membership.company.subscriptions[0].is_email_sending_quota_limited;

  return isEmailSendingQuotaLimited;
}

export function validateSendingQuotaFullyLimited(user: IUser) {
  const isWhatsappSendingQuotaLimited =
    user?.membership.company.subscriptions[0].is_whatsapp_sending_quota_limited;

  const isEmailSendingQuotaLimited =
    user?.membership.company.subscriptions[0].is_email_sending_quota_limited;

  return isWhatsappSendingQuotaLimited && isEmailSendingQuotaLimited;
}
