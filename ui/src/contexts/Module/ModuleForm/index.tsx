import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';

import { AxiosError } from 'axios';
import { t } from 'i18next';
import { useSearchParams } from 'next/navigation';

import { useModuleDynamicTabs } from '@/contexts/Module/ModuleDynamicTabs';
import {
  ModuleAttachmentsProvider,
  useModuleAttachments,
} from '@/contexts/Module/ModuleForm/Attachments';
import {
  ModuleChangedDocumentsProvider,
  useModuleChangedDocuments,
} from '@/contexts/Module/ModuleForm/ChangedDocuments';
import {
  ModuleFieldValue,
  ModuleFieldValuesProvider,
  useModuleFieldValues,
} from '@/contexts/Module/ModuleForm/DynamicValues';
import useFirstDataFetch from '@/hooks/useFirstDataFetch';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import {
  DynamicFieldOption,
  DynamicFieldTab,
  DynamicFieldTypeEnum,
} from '@/types/api/dynamicFieldTabs';
import { IModule, IModuleDynamicFieldValue } from '@/types/api/module';
import { downloadFile } from '@/utils/dom';
import { validateDynamicFields } from '@/utils/dynamicFields';
import { handleErrorAsync } from '@/utils/handlers';
import { validateModuleForm } from '@/utils/module';

export const MandatoryTabs = {
  Data: 'Dados',
  PropertyData: 'Dados do imóvel',
  CreditAnalysis: 'Análise de crédito',
  Documents: 'Documentos',
  Evolution: 'Evolução',
  Accountability: 'Prestação de contas',
  ContractValues: 'Valores do contrato',
  Attachments: 'Anexos',
} as const;

export const fileManagementTabs = [
  MandatoryTabs.Documents,
  MandatoryTabs.Attachments,
  MandatoryTabs.Accountability,
] as string[];

type ModuleType = 'analysis' | 'contracts' | 'customer';

interface IModuleFormContext {
  module: Partial<IModule> | null;
  setModule: Dispatch<SetStateAction<Partial<IModule> | null>>;
  customerDynamicTabs: DynamicFieldTab[] | null;
  isSubmitting: boolean;
  setIsSubmitting: Dispatch<SetStateAction<boolean>>;
  onSubmit: (submittedModule: SubmittedModule) => Promise<void>;
  initialModule: IModule | null;
  moduleType: ModuleType;
}

const ModuleFormContext = createContext({} as IModuleFormContext);
ModuleFormContext.displayName = 'ModuleFormContext';

interface IModuleFormProvider {
  children: ReactNode;
  module?: IModule | null;
  moduleType: ModuleType;
  onSubmit: (submittedModule: SubmittedModule) => Promise<void>;
}

export const ModuleFormProvider = (props: IModuleFormProvider) => {
  const searchParams = useSearchParams();
  const {
    children,
    module: initialModule = null,
    moduleType,
    onSubmit,
  } = props;

  const { dynamicTabs } = useModuleDynamicTabs();

  const initialModuleRef = useRef(initialModule);
  const [module, setModule] = useState<Partial<IModule> | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [customerDynamicTabs] = useFirstDataFetch<DynamicFieldTab[]>({
    url: `/api/dynamic_field_tabs/?module=customers`,
  });

  const initialDynamicValuesRef = useRef(initialModule?.dynamic_values ?? []);

  useEffect(() => {
    initialDynamicValuesRef.current = initialModule?.dynamic_values ?? [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialModule?.id]);

  const value = {
    initialModule: initialModuleRef.current,
    module,
    setModule,
    isSubmitting,
    setIsSubmitting,
    onSubmit,
    customerDynamicTabs,
    moduleType,
  };

  const allModuleFields = dynamicTabs.flatMap((tab) => [
    ...tab.no_groups_dynamic_fields,
    ...tab.groups.flatMap(({ fields }) => fields),
  ]);

  useEffect(() => {
    const cpfCustomer = searchParams.get('cpf');
    const nameCustomer = searchParams.get('name');
    const idCustomer = Number(searchParams.get('id'));
    const hasParams = cpfCustomer && nameCustomer && idCustomer;
    if (hasParams) {
      setModule((prev) => {
        if (prev?.customers && prev.customers.length > 0) return prev;
        const customer = {
          id: idCustomer,
          name: nameCustomer,
          cpf: cpfCustomer,
          documents: [],
        };
        return { ...prev, customers: [customer] };
      });
    }
  }, [searchParams]);

  useEffect(() => {
    if (initialModule?.id) {
      setModule((prev) => {
        if (prev?.id !== initialModule.id) return initialModule;
        return prev;
      });

      if (initialModule?.id !== initialModuleRef.current?.id) {
        initialModuleRef.current = initialModule;
      }
    }
  }, [initialModule]);

  return (
    <ModuleFormContext.Provider value={value}>
      <ModuleFieldValuesProvider
        isEditingModule={Boolean(module?.id)}
        dynamicFieldValues={initialDynamicValuesRef.current}
        dynamicFields={allModuleFields}
      >
        <ModuleChangedDocumentsProvider>
          <ModuleAttachmentsProvider
            module={moduleType}
            moduleId={initialModule?.id}
          >
            {children}
          </ModuleAttachmentsProvider>
        </ModuleChangedDocumentsProvider>
      </ModuleFieldValuesProvider>
    </ModuleFormContext.Provider>
  );
};

type SimpleModule = Omit<
  IModule,
  | 'dynamic_values'
  | 'customers'
  | 'responsible_users'
  | 'company_partners'
  | 'required_dynamic_fields'
  | 'unrequired_dynamic_fields'
>;

interface SubmittedModule extends Partial<SimpleModule> {
  dynamic_values: Omit<IModuleDynamicFieldValue, 'id'>[];
  customers: Array<number>;
  responsible_users: Array<number>;
  company_partners: Array<{
    company_partner: number;
    responsible_contacts: Array<number>;
  }>;
  required_dynamic_fields: Array<number>;
  unrequired_dynamic_fields: Array<number>;
}

export const CustomerDynamicName = {
  DocumentsTab: 'Documentos',
  PersonalDataGroup: 'Documentos pessoais',
} as const;

export const useModulesForm = () => {
  const { t } = useTranslation();

  const { dynamicTabs } = useModuleDynamicTabs();
  const { fieldErrors, fieldValues, setFieldErrors, updateValue } =
    useModuleFieldValues();
  const {
    changeDocument,
    updateAllChangedDocuments,
    changedDocuments,
    changedDocumentsErrors,
  } = useModuleChangedDocuments();
  const { attachments, isFetchingAttachments, setAttachments } =
    useModuleAttachments();

  const context = useContext(ModuleFormContext);

  if (!context) {
    throw Error('useModulesForm must be used inside a ModuleFormProvider');
  }

  const customerDocumentsTab = useMemo(
    () =>
      context.customerDynamicTabs?.find(
        (tab) => tab.name === CustomerDynamicName.DocumentsTab,
      ),
    [context.customerDynamicTabs],
  );
  const customerPersonalDataGroup = useMemo(
    () =>
      customerDocumentsTab?.groups.find(
        (g) => g.name === CustomerDynamicName.PersonalDataGroup,
      ),
    [customerDocumentsTab],
  );

  const _updateAllChangedDocuments = async () => {
    const moduleId = context.module?.id;
    const moduleDocuments = context.module?.documents;
    if (!moduleId || !moduleDocuments) return;

    const initialRequired =
      context.initialModule?.required_dynamic_fields?.map(({ id }) => id) ?? [];
    const required =
      context.module?.required_dynamic_fields?.map(({ id }) => id) ?? [];

    const initialUnrequired =
      context.initialModule?.unrequired_dynamic_fields?.map(({ id }) => id) ??
      [];
    const unrequired =
      context.module?.unrequired_dynamic_fields?.map(({ id }) => id) ?? [];

    const hasRequiredDiff =
      initialRequired?.length !== required?.length ||
      initialRequired?.some((id) => !required?.includes(id)) ||
      required?.some((id) => !initialRequired?.includes(id));

    const hasUnrequiredDiff =
      initialUnrequired?.length !== unrequired?.length ||
      initialUnrequired?.some((id) => !unrequired?.includes(id)) ||
      unrequired?.some((id) => !initialUnrequired?.includes(id));

    context.setIsSubmitting(true);

    const [response, error] = await handleErrorAsync(async () => {
      if (hasRequiredDiff || hasUnrequiredDiff) {
        const { required_dynamic_fields, unrequired_dynamic_fields } =
          parseSubmittedModule(context.module, fieldValues, dynamicTabs);
        await api.put(`/api/${context.moduleType}/${context.module?.id}/`, {
          required_dynamic_fields,
          unrequired_dynamic_fields,
        });
      }
      return await updateAllChangedDocuments(moduleDocuments);
    }).finally(() => context.setIsSubmitting(false));

    if (error) {
      Toast('error', error.message);
      return;
    }

    context.setModule((prev) => {
      if (!prev) return prev;

      const documents = prev.documents?.map((document) => {
        const updatedDocument = response.find(
          ({ dynamic_field }) => dynamic_field.id === document.dynamic_field.id,
        );
        return updatedDocument || document;
      });
      const customers = prev.customers?.map((c) => {
        const updatedCustomerDoc = c.documents.map((document) => {
          const updatedDocument = response.find(
            ({ dynamic_field: { id } }) => id === document.dynamic_field.id,
          );
          return updatedDocument || document;
        });
        return { ...c, documents: updatedCustomerDoc };
      });
      return { ...prev, documents: documents, customers: customers };
    });

    const message =
      response.length === 1
        ? t('O documento foi atualizado com sucesso!')
        : t('Os documentos foram atualizados com sucesso!');
    Toast('success', message);
  };

  const onSubmit = async () => {
    const [, error] = await handleErrorAsync(
      async () => await validateModuleForm(context.module),
    );

    if (error) {
      Toast('error', error.message);
      return;
    }

    const allFields = dynamicTabs.flatMap((tab) => {
      if (fileManagementTabs.includes(tab.name)) return [];

      return [
        ...tab.no_groups_dynamic_fields,
        ...tab.groups.flatMap((group) => group.fields),
      ];
    });

    let errors = await validateDynamicFields(allFields, fieldValues);
    errors = enforceUfCidadePair(allFields, fieldValues, errors);

    if (errors) {
      setFieldErrors(errors);
      const errorIds = Object.keys(errors);

      const fieldInError = (field: DynamicFieldOption) =>
        errorIds.includes(String(field.id));

      const tabsWithErrors = dynamicTabs.reduce<string[]>((acc, tab) => {
        const hasNoGroupError = tab.no_groups_dynamic_fields.some(fieldInError);
        const hasGroupError = tab.groups.some((group) =>
          group.fields.some(fieldInError),
        );
        if (hasNoGroupError || hasGroupError) acc.push(tab.name);
        return acc;
      }, []);

      const errorMessage = t('Erros encontrados na(s) aba(s): {{tabs}}.', {
        tabs: tabsWithErrors.join(', '),
      });
      Toast('error', errorMessage);
      return;
    }

    context.setIsSubmitting(true);
    await context
      .onSubmit(parseSubmittedModule(context.module, fieldValues, dynamicTabs))
      .finally(() => context.setIsSubmitting(false));
  };

  const downloadZipFromApi = async (type: 'documents' | 'attachments') => {
    if (!context.module) return;

    const moduleNameMap = {
      analysis: t('Analise'),
      contracts: t('Contrato'),
      customer: t('Cliente'),
    };

    const moduleName = `${moduleNameMap[context.moduleType]}-${context.module.number}`;

    const { endpoint, fileName } = {
      documents: {
        endpoint: 'download_documents',
        fileName: `${t('Documentos')}_${moduleName}`,
      },
      attachments: {
        endpoint: 'download_attachments',
        fileName: `${t('Anexos')}_${moduleName}`,
      },
    }[type];

    const [, error] = await handleErrorAsync(async () => {
      const url = `/api/${context.moduleType}/${context.module?.id}/${endpoint}/`;
      const config = {
        responseType: 'arraybuffer' as const,
        headers: { 'Content-Type': 'application/json' },
      };

      try {
        const { data } = await api.post(url, {}, config);
        downloadFile(data, fileName, 'zip');
      } catch (e) {
        const _error = e as AxiosError;

        // Convert response.data from ArrayBuffer to an object before throwing the error.
        if (_error?.response?.data instanceof ArrayBuffer) {
          const response = Object.assign({}, _error.response, {
            data: parseArrayBuffer(_error.response?.data),
          });
          Object.defineProperty(_error, 'response', { value: response });
        }

        throw _error;
      }
    });

    if (error) {
      Toast('error', error.message);
    } else {
      Toast('success', t('Os arquivos foram baixados com sucesso!'));
    }
  };

  const downloadAllModuleDocuments = async () => {
    await downloadZipFromApi('documents');
  };

  const downloadAllModuleAttachments = async () => {
    await downloadZipFromApi('attachments');
  };

  return {
    fieldErrors,
    fieldValues,
    changedDocuments,
    changedDocumentsErrors,
    changeDocument,
    updateAllChangedDocuments: _updateAllChangedDocuments,
    downloadAllModuleDocuments,
    downloadAllModuleAttachments,
    attachments,
    isFetchingAttachments,
    setAttachments,
    module: context.module,
    isSubmitting: context.isSubmitting,
    customersDynamicTabs: context.customerDynamicTabs,
    customerPersonalDataGroup,
    updateModule: context.setModule,
    updateValue,
    onSubmit,
    moduleType: context.moduleType,
  };
};

function parseSubmittedModule(
  module: Partial<IModule> | null,
  fieldValues: ModuleFieldValue,
  dynamicTabs: DynamicFieldTab[] = [],
) {
  const fieldTypeMap = dynamicTabs.reduce(
    (acc: Record<number, DynamicFieldTypeEnum>, tab) => {
      const mapFieldType = (field: DynamicFieldOption) => {
        acc[field.id] = field.type;
      };

      tab.no_groups_dynamic_fields.forEach(mapFieldType);
      tab.groups.forEach((group) => group.fields.forEach(mapFieldType));
      return acc;
    },
    {},
  );

  return {
    ...module,
    customers: module?.customers?.map((c) => c.id) || [],
    responsible_users: module?.responsible_users?.map((c) => c.id) || [],
    company_partners:
      module?.company_partners?.map((p) => ({
        company_partner: p.id,
        responsible_contacts: p.responsible_contacts.map((c) => c.id),
      })) || [],
    dynamic_values: Object.entries(fieldValues).reduce(
      (acc, [key, value]) => {
        if (!value) return acc;

        let newValue = value;
        const type = fieldTypeMap[Number(key)];

        if (
          type === DynamicFieldTypeEnum.Date &&
          typeof value === 'string' &&
          /^\d{4}-\d{2}-\d{2}T/.test(value)
        ) {
          newValue = value.split('T')[0];
        }

        acc.push({ field: Number(key), value: newValue });
        return acc;
      },
      [] as Array<{ field: number; value: string | null }>,
    ),
    required_dynamic_fields:
      module?.required_dynamic_fields?.map(({ id }) => id) ?? [],
    unrequired_dynamic_fields:
      module?.unrequired_dynamic_fields?.map(({ id }) => id) ?? [],
  };
}

function enforceUfCidadePair(
  allFields: DynamicFieldOption[],
  fieldValues: ModuleFieldValue,
  currentErrors: Record<number, string> | null,
) {
  const uf = allFields.find((f) => /^uf/i.test(f.name));
  const city = allFields.find((f) => /^cidade/i.test(f.name));
  if (!uf || !city) return currentErrors;

  const ufVal = fieldValues[uf.id];
  const cityVal = fieldValues[city.id];

  if (!ufVal || (ufVal && cityVal)) return currentErrors;

  const nextErrors = currentErrors ? { ...currentErrors } : {};
  nextErrors[city.id] = t('Este campo é obrigatório');
  return nextErrors;
}

function parseArrayBuffer(buffer: ArrayBuffer) {
  return JSON.parse(new TextDecoder('utf-8').decode(buffer));
}

export type { SubmittedModule, ModuleType };
