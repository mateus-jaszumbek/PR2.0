import { GenericAbortSignal } from 'axios';

import { ChangedDocuments } from '@/contexts/Module/ModuleForm/ChangedDocuments';
import { t } from '@/i18n';
import { api } from '@/services/api';
import { IApiPagination } from '@/types/api';
import { IModule } from '@/types/api/module';

import { handleErrorAsync } from './handlers';

export async function getModuleList<T = IModule>(
  params: Record<string, string> = {},
  options?: { signal?: GenericAbortSignal; module?: string },
) {
  const { signal, module = 'analysis' } = options || {};

  const biddenMessage = (() => {
    switch (module) {
      case 'analysis':
        return t(
          'Você não tem autorização para visualizar a lista de análises',
        );
      case 'contracts':
        return t(
          'Você não tem autorização para visualizar a lista de contratos',
        );
      case 'customers':
        return t(
          'Você não tem autorização para visualizar a lista de clientes',
        );
      default:
        return t('Você não tem autorização para visualizar esta lista');
    }
  })();

  return await handleErrorAsync(
    async () => {
      const searchParams = new URLSearchParams(params);
      const endpoint = `/api/${module}/?${searchParams}`;
      const { data } = await api.get<IApiPagination<T>>(endpoint, {
        signal,
      });
      return data;
    },
    {
      biddenMessage,
    },
  );
}

export async function validateChangedDocuments(
  changedDocuments: ChangedDocuments,
) {
  return new Promise<Record<
    number,
    { issued_at?: string; expires_at?: string }
  > | null>((resolve) => {
    const errors: Record<number, { issued_at?: string; expires_at?: string }> =
      {};

    const isValidDate = (date: Date | undefined) => {
      return (
        date instanceof Date &&
        (isNaN(date.getTime()) || date.getTime() <= new Date(0).getTime())
      );
    };

    Object.entries(changedDocuments).forEach(
      ([documentId, { expires_at, issued_at }]) => {
        const invalidDateMessage = t('Data inválida');

        if (isValidDate(issued_at)) {
          errors[Number(documentId)] = { issued_at: invalidDateMessage };
        } else if (isValidDate(expires_at)) {
          errors[Number(documentId)] = { expires_at: invalidDateMessage };
        }
      },
    );

    if (Object.values(errors).length > 0) {
      return resolve(errors);
    }

    return resolve(null);
  });
}

export async function validateModuleForm(module: Partial<IModule> | null) {
  if ((module?.customers?.length || 0) === 0) {
    const message = t('É necessário adicionar pelo menos um proponente!');
    throw Error(message);
  }

  const hasPartnersWithoutContact = !!module?.company_partners?.some(
    (p) => p.responsible_contacts.length === 0,
  );

  if (hasPartnersWithoutContact) {
    const message = t(
      'É necessário adicionar pelo menos um contato responsável para cada parceiro!',
    );
    throw Error(message);
  }
}

export const formatModuleNumber = (moduleNumber?: string) => {
  return moduleNumber ? moduleNumber.trim().padStart(10, '0') : '';
};

export const formatWorkflowPositionCode = (
  groupPosition: number,
  stagePosition: number,
) => {
  return `${String(groupPosition)}.${String(stagePosition).padStart(2, '0')}`;
};
