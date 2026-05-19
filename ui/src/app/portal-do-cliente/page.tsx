'use client';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';

import { getFieldDocument } from '@/components/Module/Form/Tabs/Documents';
import { FileHandlerParams } from '@/components/Module/Form/Tabs/Documents/AttachButton';
import { useLoading } from '@/contexts/LoadingContext';
import useFirstDataFetch from '@/hooks/useFirstDataFetch';
import portalCliente from '@/images/portal-cliente.svg';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { DynamicFieldTab } from '@/types/api/dynamicFieldTabs';
import { IModule, IModuleDocument } from '@/types/api/module';
import { validateFile } from '@/utils';
import { ROUTES, ALLOWED_FILE_TYPES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { cpfMask } from '@/utils/masks';
import { formatModuleNumber } from '@/utils/module';
import {
  Box,
  CircularProgress,
  Typography,
  useMediaQuery,
} from '@mui/material';

import { DocumentGroup } from './DocumentGroup';
import { CustomProgressBar } from './DocumentProgressBar';
import PortalDocumentCard from './PortalDocumentCard';
import PortalDocumentsGrid from './PortalDocumentsGrid';

type FileParams = {
  file: File;
  fieldId: number;
  objectId: number;
  model: 'analysis' | 'contract' | 'customer';
};

export default function ClientPortal() {
  const { t } = useTranslation();

  const { setIsLoading } = useLoading();

  const router = useRouter();

  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));
  const search = useSearchParams();

  const moduleParam = search.get('module');
  const id = search.get('id');
  const key = search.get('key');

  const moduleTranslated = moduleParam === 'analysis' ? 'Análise' : 'Contrato';

  const [module, setModule] = useState<IModule | null>(null);

  const [initialModule] = useFirstDataFetch<IModule>({
    url: `/api/${moduleParam}/${id}/?key=${key}`,
    onError: (error) => {
      Toast('error', error.message);
      router.push(ROUTES.home);
    },
    preventFetch: key === module?.key,
  });

  const [dynamicModuleTabs] = useFirstDataFetch<Array<DynamicFieldTab>>({
    url: `api/dynamic_field_tabs/?module=${moduleParam}&key=${key}`,
    onError: (error) => {
      Toast('error', error.message), router.push(ROUTES.home);
    },
    preventFetch: !moduleParam,
  });

  const [dynamicCustomerTabs] = useFirstDataFetch<Array<DynamicFieldTab>>({
    url: `api/dynamic_field_tabs/?module=customers&key=${key}`,
    onError: (error) => {
      Toast('error', error.message), router.push(ROUTES.home);
    },
  });

  const moduleDocs = dynamicModuleTabs?.find((g) => g.name === 'Documentos');
  const customerDocs = dynamicCustomerTabs?.find(
    (g) => g.name === 'Documentos',
  );

  const documentsGroup =
    moduleDocs && customerDocs
      ? {
          ...moduleDocs,
          groups: [...customerDocs.groups, ...moduleDocs.groups],
        }
      : (moduleDocs ?? customerDocs);

  const groups = documentsGroup?.groups;

  const documentsProgressPercent = (() => {
    if (!documentsGroup) return 0;

    const sourceModule = module ?? initialModule;

    const unrequiredIds =
      sourceModule?.unrequired_dynamic_fields?.map((u) => u?.id) ?? [];

    const requiredIds =
      sourceModule?.required_dynamic_fields?.map((f) => f.id) ?? [];

    const customers = sourceModule?.customers ?? [];

    const allFields = documentsGroup.groups.flatMap((group) => group.fields);

    let totalRequired = 0;
    let delivered = 0;

    allFields.forEach((f) => {
      const isEffectivelyRequired =
        requiredIds.includes(f.id) ||
        (f.is_required && !unrequiredIds.includes(f.id));

      if (!isEffectivelyRequired) return;

      if (f.module === 'customers') {
        totalRequired += customers.length;

        customers.forEach((c) => {
          const customer = sourceModule?.customers?.find(
            (cc) => cc.id === c.id,
          );
          const has = Boolean(
            customer?.documents?.some((d) => d.dynamic_field?.id === f.id),
          );
          if (has) delivered += 1;
        });
      } else {
        totalRequired += 1;
        const has = Boolean(
          (sourceModule?.documents ?? []).some(
            (d) => d.dynamic_field?.id === f.id,
          ),
        );
        if (has) delivered += 1;
      }
    });

    const percent =
      totalRequired > 0 ? Math.round((delivered / totalRequired) * 100) : 0;

    return percent;
  })();

  const sendFileToApi = async (params: FileHandlerParams) => {
    const { file, model, objectId, fieldId } = params;
    return handleErrorAsync(async () => {
      setIsLoading(true);

      const formData = new FormData();
      formData.append('file', file);
      formData.append('model', model);
      formData.append('object_id', String(objectId));
      formData.append('dynamic_field', String(fieldId));

      const { data } = await api.post<IModuleDocument>(
        `/api/documents/?key=${module?.key}`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      );

      return data;
    }).finally(() => setIsLoading(false));
  };

  const handleAttachDocument = async (params: FileParams) => {
    const { file } = params;

    const [validatedFile, validateError] = await handleErrorAsync(async () =>
      validateFile(file, {
        allowedTypes: ALLOWED_FILE_TYPES,
        maxSize: 9 * 1024 * 1024,
      }),
    );

    if (validateError) {
      Toast('error', validateError.message);
      return;
    }

    const [response, error] = await sendFileToApi({
      ...params,
      file: validatedFile,
    });

    if (error) {
      Toast('error', error.message);
      return;
    }

    if (!response) return;

    Toast('success', t('Arquivo anexado com sucesso!'));

    setModule((prev) => {
      if (!prev) return prev;

      if (params.model === 'customer') {
        const customers = prev.customers?.map((c) => {
          if (c.id !== params.objectId) return c;
          return { ...c, documents: [...(c.documents ?? []), response] };
        });

        return { ...prev, customers };
      }

      return { ...prev, documents: [...(prev.documents ?? []), response] };
    });
  };

  const handleEditDocument = async (params: FileHandlerParams) => {
    const { file } = params;

    const [validatedFile, validateError] = await handleErrorAsync(async () =>
      validateFile(file, {
        allowedTypes: ALLOWED_FILE_TYPES,
        maxSize: 9 * 1024 * 1024,
      }),
    );

    if (validateError) {
      Toast('error', validateError.message);
      return;
    }

    const [response, error] = await sendFileToApi({
      ...params,
      file: validatedFile,
    });

    if (error) {
      Toast('error', error.message);
      return;
    }
    if (!response) return;

    Toast('success', t('Arquivo alterado com sucesso!'));

    setModule((prev) => {
      if (!prev) return prev;

      if (params.model === 'customer') {
        const customers = prev.customers?.map((c) => {
          if (c.id !== params.objectId) return c;
          const updatedDocuments = c.documents?.map((doc) => {
            if (doc.dynamic_field.id !== response.dynamic_field.id) return doc;
            return response;
          });
          return { ...c, documents: updatedDocuments };
        });

        return { ...prev, customers };
      }

      const updatedDocuments = prev.documents?.map((doc) => {
        if (doc.dynamic_field.id !== response.dynamic_field.id) return doc;
        return response;
      });
      return { ...prev, documents: updatedDocuments };
    });
  };

  useEffect(() => {
    if (initialModule?.id) setModule(initialModule);
  }, [initialModule]);

  if (!initialModule || !dynamicModuleTabs || !dynamicCustomerTabs) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', height: '100vh' }}>
        <CircularProgress size={80} />
      </Box>
    );
  } else {
    return (
      <Box
        display="flex"
        flexDirection="column"
        alignItems="center"
        gap={mdUp ? 4 : 0}
        sx={{
          pb: mdUp ? 14 : 2,
        }}
      >
        <Image
          src={portalCliente}
          alt={t('Portal do Cliente')}
          layout="responsive"
        />
        <Box
          sx={{
            maxWidth: '890px',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
            padding: { xs: 2, md: 0 },
          }}
        >
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Typography
              variant={mdUp ? 'h4' : 'h5'}
              fontWeight="medium"
              align="center"
            >
              {t('Acompanhe seu processo')}
            </Typography>
            <Box>
              <Typography variant="body1" align="center">
                {t('Seja bem-vindo(a) ao Portal do Cliente!')}
              </Typography>
              <Typography variant="body1" align="center">
                {t(
                  'Aqui você poderá enviar sua documentação e acompanhar em tempo real o andamento do seu processo.',
                )}
              </Typography>
            </Box>
          </Box>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Typography
              variant={mdUp ? 'h4' : 'h5'}
              fontWeight="medium"
              align="center"
            >
              {t(`{{ module }} nº {{ number }}`, {
                module: moduleTranslated,
                number: formatModuleNumber(module?.number) || '-',
              })}
            </Typography>

            <Box>
              {module?.customers?.map(({ id, name, cpf }, i) => {
                return (
                  <Typography key={id} variant="body1" align="center">
                    {t('Proponente {{position}}: {{name}} / CPF: {{cpf}}', {
                      position: i + 1,
                      name: name ?? '',
                      cpf: cpfMask(cpf) ?? '',
                    })}
                  </Typography>
                );
              })}
            </Box>
          </Box>
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 0.25,
            }}
          >
            <Typography variant="caption" color="text.secondary">
              {t('Progresso em %')}
            </Typography>

            <CustomProgressBar
              value={documentsProgressPercent}
              backgroundColor="#99E699"
              text={`${documentsProgressPercent}%`}
            />
          </Box>
        </Box>
        <Box
          sx={{
            mt: 6,
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
            width: '100%',
            maxWidth: '1200px',
            padding: { xs: 2, md: 0 },
          }}
        >
          <Typography variant={mdUp ? 'h4' : 'h5'} fontWeight="medium">
            {t('Documentação')}
          </Typography>
          <Box>
            <Typography variant="body1">
              {t(
                'Envie os documentos listados abaixo. Os documentos devem estar totalmente legíveis e preferencialmente em formato PDF.',
              )}
            </Typography>
            <Typography variant="body1">
              {t('Tamanho máximo por documento: 9MB.')}
            </Typography>
          </Box>
        </Box>

        {(() => {
          const sourceModule = module ?? initialModule;
          const unrequiredIds =
            sourceModule?.unrequired_dynamic_fields?.map((u) => u?.id) ?? [];
          const requiredIds =
            sourceModule?.required_dynamic_fields?.map((f) => f.id) ?? [];
          const customers = sourceModule?.customers ?? [];
          const moduleDocuments = sourceModule?.documents ?? [];

          type SimpleFileParams = { file: File; fieldId: number };

          const attachModule = async ({ file, fieldId }: SimpleFileParams) =>
            handleAttachDocument({
              file,
              fieldId,
              objectId: Number(id),
              model: moduleParam === 'analysis' ? 'analysis' : 'contract',
            });

          const editModule = async ({ file, fieldId }: SimpleFileParams) =>
            handleEditDocument({
              file,
              fieldId,
              objectId: Number(id),
              model: moduleParam === 'analysis' ? 'analysis' : 'contract',
            });

          const makeAttachCustomer = (customerId: number) => {
            return async ({ file, fieldId }: SimpleFileParams) =>
              handleAttachDocument({
                file,
                fieldId,
                objectId: customerId,
                model: 'customer',
              });
          };

          const makeEditCustomer = (customerId: number) => {
            return async ({ file, fieldId }: SimpleFileParams) =>
              handleEditDocument({
                file,
                fieldId,
                objectId: customerId,
                model: 'customer',
              });
          };

          const moduleRequirementBase = {
            required_dynamic_fields: sourceModule?.required_dynamic_fields,
            unrequired_dynamic_fields: sourceModule?.unrequired_dynamic_fields,
          } as const;

          return (
            <Box
              display="flex"
              flexDirection="column"
              gap={2}
              sx={{
                padding: { xs: 2, md: 0 },
                maxWidth: '1200px',
                width: '100%',
              }}
            >
              {groups?.map((group) => {
                const customerFields = group.fields.filter(
                  (f) => f.module === 'customers',
                );
                const moduleFields = group.fields.filter(
                  (f) => f.module !== 'customers',
                );

                const filteredModuleFields = moduleFields.filter(
                  (f) =>
                    requiredIds.includes(f.id) ||
                    (f.is_required && !unrequiredIds.includes(f.id)),
                );

                if (mdUp) {
                  return (
                    <Box key={group.id}>
                      {filteredModuleFields.length > 0 && (
                        <DocumentGroup groupName={group.name} showBottomLine>
                          <PortalDocumentsGrid
                            fields={filteredModuleFields}
                            documents={moduleDocuments}
                            moduleRequirement={moduleRequirementBase}
                            onAttachDocument={attachModule}
                            onEditDocument={editModule}
                          />
                        </DocumentGroup>
                      )}

                      {customers.map((customer) => {
                        const filteredCustomerFields = customerFields.filter(
                          (f) =>
                            requiredIds.includes(f.id) ||
                            (f.is_required && !unrequiredIds.includes(f.id)),
                        );
                        if (filteredCustomerFields.length === 0) return null;

                        const customerDocs = customer.documents ?? [];

                        return (
                          <Box key={`${group.id}-customer-${customer.id}`}>
                            <DocumentGroup
                              groupName={`${group.name} - ${customer.name}`}
                              showBottomLine
                            >
                              <PortalDocumentsGrid
                                fields={filteredCustomerFields}
                                documents={customerDocs}
                                moduleRequirement={moduleRequirementBase}
                                onAttachDocument={makeAttachCustomer(
                                  customer.id,
                                )}
                                onEditDocument={makeEditCustomer(customer.id)}
                              />
                            </DocumentGroup>
                          </Box>
                        );
                      })}
                    </Box>
                  );
                }

                return (
                  <Box key={group.id}>
                    {filteredModuleFields.length > 0 && (
                      <DocumentGroup groupName={group.name} showBottomLine>
                        {filteredModuleFields.map((field) => {
                          const document =
                            getFieldDocument(field.id, moduleDocuments) ?? null;
                          return (
                            <Box key={field.id} sx={{ width: '100%' }}>
                              <PortalDocumentCard
                                field={field}
                                document={document}
                                moduleRequirement={moduleRequirementBase}
                                onAttachDocument={async ({ file }) =>
                                  attachModule({ file, fieldId: field.id })
                                }
                                onEditDocument={async ({ file }) =>
                                  editModule({ file, fieldId: field.id })
                                }
                              />
                            </Box>
                          );
                        })}
                      </DocumentGroup>
                    )}

                    {customers.map((customer) => {
                      const filteredCustomerFields = customerFields.filter(
                        (f) =>
                          requiredIds.includes(f.id) ||
                          (f.is_required && !unrequiredIds.includes(f.id)),
                      );
                      if (filteredCustomerFields.length === 0) return null;
                      const customerDocs = customer.documents ?? [];

                      return (
                        <DocumentGroup
                          key={`${group.id}-customer-${customer.id}`}
                          groupName={`${group.name} - ${customer.name}`}
                          showBottomLine
                        >
                          {filteredCustomerFields.map((field) => {
                            const document =
                              getFieldDocument(field.id, customerDocs) ?? null;
                            return (
                              <Box key={field.id} sx={{ width: '100%' }}>
                                <PortalDocumentCard
                                  field={field}
                                  document={document}
                                  moduleRequirement={moduleRequirementBase}
                                  onAttachDocument={async ({ file }) =>
                                    makeAttachCustomer(customer.id)({
                                      file,
                                      fieldId: field.id,
                                    })
                                  }
                                  onEditDocument={async ({ file }) =>
                                    makeEditCustomer(customer.id)({
                                      file,
                                      fieldId: field.id,
                                    })
                                  }
                                />
                              </Box>
                            );
                          })}
                        </DocumentGroup>
                      );
                    })}
                  </Box>
                );
              })}
            </Box>
          );
        })()}
      </Box>
    );
  }
}
