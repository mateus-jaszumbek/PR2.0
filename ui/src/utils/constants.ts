import { createElement } from 'react';
import { CountryData, defaultCountries } from 'react-international-phone';

import DecimalInputBase from '@/components/DecimalInputBase';
import MicroInputBase from '@/components/MicroInputBase';
import NumberInputBase from '@/components/NumberInputBase';
import { BillingInterval } from '@/types/api/plans';
import { InputAdornment } from '@mui/material';

export const PAGE_SIZE = 10;

export const HTTP_STATUS_CODE = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
} as const;

export const ONE_DAY_IN_SECONDS = 60 * 60 * 24;

export const FALLBACK_LANGUAGE = 'pt';
export const SUPPORTED_LANGUAGES = ['pt', 'es', 'en'];

export const inputCpfMask = '___.___.___-__';
export const inputCnpjMask = '__.___.___/____-__';
export const inputCepMask = '_____-___';
export const inputRGMask = '__.___.___-__';
export const inputCNHMask = '___.____.___-__';
export const inputPhoneMask = '(__) _____-____';

export const ALLOWED_IMAGE_FILE_TYPES = {
  jpg: 'image/jpg',
  jpeg: 'image/jpeg',
  png: 'image/png',
};

export const ALLOWED_DOCUMENT_FILE_TYPES = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  txt: 'text/plain',
  odt: 'application/vnd.oasis.opendocument.text',
};

export const ALLOWED_SPREADSHEET_FILE_TYPES = {
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ods: 'application/vnd.oasis.opendocument.spreadsheet',
};

export const ALLOWED_PRESENTATION_FILE_TYPES = {
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  odp: 'application/vnd.oasis.opendocument.presentation',
};

export const ALLOWED_FILE_TYPES = {
  ...ALLOWED_IMAGE_FILE_TYPES,
  ...ALLOWED_DOCUMENT_FILE_TYPES,
  ...ALLOWED_SPREADSHEET_FILE_TYPES,
  ...ALLOWED_PRESENTATION_FILE_TYPES,
};

export const MAXIMUM_FILE_SIZE_ALLOWED = 30 * 1024 * 1024; // 30MB

export const ROUTES = {
  login: '/login',
  home: '/home',
  customer_portal: '/portal-do-cliente',
  analysis: {
    index: '/analises',
    new: '/analises/nova',
    edit: '/analises/editar',
  },
  contracts: {
    index: '/contratos',
    new: '/contratos/novo',
    edit: '/contratos/editar',
  },
  task_control: '/controle-de-tarefas',
  archives: '/arquivos',
  my_profile: {
    index: '/meu-perfil',
    edit: '/meu-perfil/editar',
    edit_password: '/meu-perfil/editar-senha',
  },
  customers: {
    index: '/clientes',
    new: '/clientes/novo',
    edit: '/clientes/editar',
  },
  settings: {
    index: '/configuracoes',
    tokens: {
      index: '/configuracoes/tokens',
      new_token: '/configuracoes/tokens/novo/',
      edit: '/configuracoes/tokens/editar/',
    },
    plans: '/configuracoes/planos',
    users: {
      index: '/configuracoes/usuarios',
      invite: '/configuracoes/usuarios/convidar/',
      edit: '/configuracoes/usuarios/editar/',
    },
    access_profiles: {
      index: '/configuracoes/perfis-de-acesso',
      new: '/configuracoes/perfis-de-acesso/novo',
      edit: '/configuracoes/perfis-de-acesso/editar',
    },
    partners: {
      index: '/configuracoes/parceiros',
      new: '/configuracoes/parceiros/novo',
      edit: '/configuracoes/parceiros/editar',
    },
    notifications: {
      index: '/configuracoes/notificacoes',
    },
    custom_fields: {
      index: '/configuracoes/campos-personalizados',
    },
    groups_and_stages: {
      index: '/configuracoes/grupos-e-etapas',
    },
    company_data: '/configuracoes/dados-da-empresa',
    my_plan: '/configuracoes/meu-plano',
  },
  reports: '/relatorios',
  help: '/ajuda',
} as const;

export const SPECIAL_CHARACTERS_REGEX = /[!@#$%^&*(),.?":{}|<>_\[\]\\/'`~+=;]/;

export const withCustomBRPhoneCountry = defaultCountries.map(
  ([code, countryISOCode, dialCode, phoneFormat, priority, areaCodes]) => {
    if (countryISOCode === 'br') {
      phoneFormat = {
        '/^\\d{2}9/': '(..) .....-....',
        '/^\\d{2}[1-5]/': '(..) ....-....',
        default: '(..) .....-....',
      };
    }
    return [code, countryISOCode, dialCode, phoneFormat, priority, areaCodes];
  },
) as CountryData[];

export const withCustomBRCellPhoneOnlyCountry = defaultCountries.map(
  ([code, countryISOCode, dialCode, phoneFormat, priority, areaCodes]) => {
    if (countryISOCode === 'br') phoneFormat = '(..) .....-....';
    return [code, countryISOCode, dialCode, phoneFormat, priority, areaCodes];
  },
) as CountryData[];

export const withCustomBRResidentialPhoneOnlyCountry = defaultCountries.map(
  ([code, countryISOCode, dialCode, phoneFormat, priority, areaCodes]) => {
    if (countryISOCode === 'br') phoneFormat = '(..) ....-....';
    return [code, countryISOCode, dialCode, phoneFormat, priority, areaCodes];
  },
) as CountryData[];

export const installmentsPerInterval = {
  [BillingInterval.MONTHLY]: 1,
  [BillingInterval.QUARTERLY]: 3,
  [BillingInterval.SEMIANNUALLY]: 6,
  [BillingInterval.ANNUALLY]: 12,
};

export const baseCurrencySlotProps = {
  input: {
    inputComponent: MicroInputBase,
    startAdornment: createElement(InputAdornment, { position: 'start' }, 'R$'),
  },
  inputLabel: { shrink: true },
};

export const integerOnlySlotProps = {
  input: {
    inputComponent: NumberInputBase,
  },
  inputLabel: { shrink: true },
};

export const decimalOnlySlotProps = {
  input: {
    inputComponent: DecimalInputBase,
  },
  inputLabel: { shrink: true },
};

export const TRIAL_PLAN_CODE = 'trial' as const;
