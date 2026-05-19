'use client';

import { memo, useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import NextLink from 'next/link';

import Dynamics from '@/components/Dynamics';
import { IOSSwitch } from '@/components/IOSSwitch';
import { ITabProps } from '@/components/Module/Form/Tabs';
import { FileHandlerParams } from '@/components/Module/Form/Tabs/Documents/AttachButton';
import DocumentCard from '@/components/Module/Form/Tabs/Documents/Card';
import DocumentsGrid from '@/components/Module/Form/Tabs/Documents/Grid';
import { useAuth } from '@/contexts/AuthContext';
import { useLoading } from '@/contexts/LoadingContext';
import { useModulesForm } from '@/contexts/Module/ModuleForm';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { ICustomerDocument } from '@/types/api/customers';
import {
  DynamicFieldOption,
  DynamicFieldTypeEnum,
} from '@/types/api/dynamicFieldTabs';
import { IModule, IModuleDocument } from '@/types/api/module';
import { ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import {
  DownloadOutlined,
  InfoOutlined,
  RemoveRedEyeOutlined,
  SendOutlined,
} from '@mui/icons-material';
import {
  Box,
  Button,
  IconButton,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material';

export enum DocumentStatusEnum {
  Pending = 'pending',
  Dismissed = 'dismissed',
  Delivered = 'delivered',
}
const moduleTypeModel = {
  analysis: 'analysis',
  contracts: 'contract',
  customer: 'customer',
} as const;

const DocumentsTab = ({ dynamicTab }: ITabProps) => {
  const { t } = useTranslation();
  const { setIsLoading } = useLoading();
  const { user } = useAuth();
  const {
    moduleType,
    isSubmitting,
    module,
    customerPersonalDataGroup,
    changeDocument,
    updateModule,
    updateAllChangedDocuments,
    downloadAllModuleDocuments,
  } = useModulesForm();

  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));

  const handleSaveDocuments = async () => await updateAllChangedDocuments();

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
        '/api/documents/',
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      );

      return data;
    }).finally(() => setIsLoading(false));
  };

  const handleAttachDocument = async (params: FileHandlerParams) => {
    const [response, error] = await sendFileToApi(params);

    if (error) {
      Toast('error', error.message);
      return;
    }

    if (!response) return;

    Toast('success', t('Arquivo anexado com sucesso!'));

    const addDocument = (d: IModuleDocument[] = []) => [...d, response];

    updateModule((prev) => {
      if (!prev) return prev;

      if (params.model === 'customer') {
        const customers = prev.customers?.map((c) => {
          if (c.id !== params.objectId) return c;
          return { ...c, documents: addDocument(c.documents) };
        });
        return { ...prev, customers };
      }

      return { ...prev, documents: addDocument(prev.documents) };
    });
  };

  const handleEditDocument = async (params: FileHandlerParams) => {
    const [response, error] = await sendFileToApi(params);

    if (error) {
      Toast('error', error.message);
      return;
    }
    if (!response) return;

    Toast('success', t('Arquivo alterado com sucesso!'));

    const updateDocuments = (documents: IModuleDocument[] = []) => {
      return documents.map((doc) =>
        doc.dynamic_field.id === response.dynamic_field.id ? response : doc,
      );
    };

    updateModule((prev) => {
      if (!prev) return prev;

      if (params.model === 'customer') {
        const customers = prev.customers?.map((c) => {
          if (c.id !== params.objectId) return c;
          return { ...c, documents: updateDocuments(c.documents) };
        });
        return { ...prev, customers };
      }

      return { ...prev, documents: updateDocuments(prev.documents) };
    });
  };

  const handleUpdateDate = (
    date: Date | null,
    params: {
      key: 'expires_at' | 'issued_at';
      document: IModuleDocument | ICustomerDocument | null;
      model: FileHandlerParams['model'];
      objectId: number;
    },
  ) => {
    const { document, key, model, objectId } = params;
    if (!date || !document) return;

    changeDocument(document.id, {
      [key]: date,
      dynamicField: document.dynamic_field.id,
      objectId,
      model,
    });
  };

  const handleChangeDocumentRequirement = useCallback(
    (dynamicField: DynamicFieldOption, checked: boolean) => {
      updateModule((prev) => {
        if (!prev) return prev;
        const { id, is_required, module, name } = dynamicField;

        let required = prev.required_dynamic_fields ?? [];
        let unrequired = prev.unrequired_dynamic_fields ?? [];

        const isUnrequired = prev.unrequired_dynamic_fields?.some(
          (f) => f.id === id,
        );
        const isRequired = prev.required_dynamic_fields?.some(
          (f) => f.id === id,
        );

        if (checked) {
          if (isUnrequired) {
            unrequired = unrequired.filter((field) => field.id !== id);
          }
          required = [...required, { id, is_required, module, name }];
        } else {
          if (isRequired) {
            required = required.filter((field) => field.id !== id);
          }
          unrequired = [...unrequired, { id, is_required, module, name }];
        }

        return {
          ...prev,
          unrequired_dynamic_fields: unrequired,
          required_dynamic_fields: required,
        };
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const handleClickDownload = async () => {
    setIsLoading(true);
    await downloadAllModuleDocuments();
    setIsLoading(false);
  };

  const handleSendPortalAccess = async () => {
    if (!module?.key) {
      Toast('error', t('Chave do módulo ausente'));
      return;
    }

    setIsLoading(true);
    const [, error] = await handleErrorAsync(async () =>
      api.post(
        `/api/${moduleType}/${module.id}/send_customer_portal_access/?key=${module.key}`,
      ),
    );
    setIsLoading(false);

    if (error) {
      Toast('error', error.message);
      return;
    }

    Toast('success', t('Acesso enviado ao Portal do Cliente'));
  };

  return (
    <Box
      display="flex"
      flexDirection="column"
      gap={2}
      flex={1}
      justifyContent="space-between"
    >
      <Dynamics.Tab>
        {dynamicTab.no_groups_dynamic_fields.length > 0 && (
          <>
            {mdUp && (
              <DocumentsGrid
                fields={dynamicTab.no_groups_dynamic_fields}
                documents={module?.documents ?? []}
                onRequirementChange={handleChangeDocumentRequirement}
                onAttachDocument={async ({ fieldId, file }) => {
                  if (!module?.id) return;
                  await handleAttachDocument({
                    fieldId,
                    file,
                    model: moduleTypeModel[moduleType],
                    objectId: module.id,
                  });
                }}
                onEditDocument={async ({ file, fieldId }) => {
                  if (!module?.id) return;
                  await handleEditDocument({
                    fieldId,
                    file,
                    model: moduleTypeModel[moduleType],
                    objectId: module.id,
                  });
                }}
                onChangeDocumentInfo={(date, { document, key }) => {
                  if (!module?.id) return;
                  handleUpdateDate(date, {
                    key,
                    document,
                    model: moduleTypeModel[moduleType],
                    objectId: module.id,
                  });
                }}
              />
            )}

            {!mdUp &&
              dynamicTab.no_groups_dynamic_fields
                .filter(({ type }) => type === DynamicFieldTypeEnum.Document)
                .map((documentField) => (
                  <DocumentCard
                    key={documentField.id}
                    onRequirementChange={handleChangeDocumentRequirement}
                    document={getFieldDocument(
                      documentField.id,
                      module?.documents ?? [],
                    )}
                    dynamicField={documentField}
                    onAttachDocument={async ({ file }) => {
                      if (!module?.id) return;
                      await handleAttachDocument({
                        file,
                        fieldId: documentField.id,
                        model: moduleTypeModel[moduleType],
                        objectId: module.id,
                      });
                    }}
                    onEditDocument={async ({ file }) => {
                      if (!module?.id) return;
                      await handleEditDocument({
                        file,
                        fieldId: documentField.id,
                        model: moduleTypeModel[moduleType],
                        objectId: module.id,
                      });
                    }}
                    onChangeDocumentInfo={(date, { document, key }) => {
                      if (!module?.id) return;
                      handleUpdateDate(date, {
                        key,
                        document,
                        model: moduleTypeModel[moduleType],
                        objectId: module.id,
                      });
                    }}
                  />
                ))}
          </>
        )}

        {module?.customers?.map((proponent) => (
          <Dynamics.Group
            key={proponent.id}
            groupName={`${t('Documentos pessoais')} - ${proponent.name}`}
            showBottomLine
          >
            {customerPersonalDataGroup && (
              <>
                {mdUp && (
                  <DocumentsGrid
                    fields={customerPersonalDataGroup.fields}
                    documents={proponent.documents}
                    onRequirementChange={handleChangeDocumentRequirement}
                    onAttachDocument={async ({ fieldId, file }) => {
                      await handleAttachDocument({
                        fieldId,
                        file,
                        model: 'customer',
                        objectId: proponent.id,
                      });
                    }}
                    onEditDocument={async ({ file, fieldId }) => {
                      await handleEditDocument({
                        fieldId,
                        file,
                        model: 'customer',
                        objectId: proponent.id,
                      });
                    }}
                    onChangeDocumentInfo={(date, { document, key }) => {
                      handleUpdateDate(date, {
                        key,
                        document,
                        model: 'customer',
                        objectId: proponent.id,
                      });
                    }}
                  />
                )}

                {!mdUp &&
                  customerPersonalDataGroup.fields
                    .filter(
                      ({ type }) => type === DynamicFieldTypeEnum.Document,
                    )
                    .map((documentField) => (
                      <DocumentCard
                        key={documentField.id}
                        onRequirementChange={handleChangeDocumentRequirement}
                        document={getFieldDocument(
                          documentField.id,
                          proponent.documents,
                        )}
                        dynamicField={documentField}
                        onAttachDocument={async ({ file }) => {
                          await handleAttachDocument({
                            file,
                            fieldId: documentField.id,
                            model: 'customer',
                            objectId: proponent.id,
                          });
                        }}
                        onEditDocument={async ({ file }) => {
                          await handleEditDocument({
                            file,
                            fieldId: documentField.id,
                            model: 'customer',
                            objectId: proponent.id,
                          });
                        }}
                        onChangeDocumentInfo={(date, { document, key }) => {
                          handleUpdateDate(date, {
                            key,
                            document,
                            model: 'customer',
                            objectId: proponent.id,
                          });
                        }}
                      />
                    ))}
              </>
            )}
          </Dynamics.Group>
        ))}

        {dynamicTab.groups.map((group) => (
          <Dynamics.Group key={group.id} groupName={group.name} showBottomLine>
            {mdUp && (
              <DocumentsGrid
                fields={group.fields}
                documents={module?.documents ?? []}
                onRequirementChange={handleChangeDocumentRequirement}
                onAttachDocument={async ({ fieldId, file }) => {
                  if (!module?.id) return;
                  await handleAttachDocument({
                    fieldId,
                    file,
                    model: moduleTypeModel[moduleType],
                    objectId: module.id,
                  });
                }}
                onEditDocument={async ({ file, fieldId }) => {
                  if (!module?.id) return;
                  await handleEditDocument({
                    fieldId,
                    file,
                    model: moduleTypeModel[moduleType],
                    objectId: module.id,
                  });
                }}
                onChangeDocumentInfo={(date, { document, key }) => {
                  if (!module?.id) return;
                  handleUpdateDate(date, {
                    key,
                    document,
                    model: moduleTypeModel[moduleType],
                    objectId: module.id,
                  });
                }}
              />
            )}

            {!mdUp &&
              group.fields
                .filter(({ type }) => type === DynamicFieldTypeEnum.Document)
                .map((documentField) => (
                  <DocumentCard
                    key={documentField.id}
                    onRequirementChange={handleChangeDocumentRequirement}
                    document={getFieldDocument(
                      documentField.id,
                      module?.documents ?? [],
                    )}
                    dynamicField={documentField}
                    onAttachDocument={async ({ file }) => {
                      if (!module?.id) return;
                      await handleAttachDocument({
                        file,
                        fieldId: documentField.id,
                        model: moduleTypeModel[moduleType],
                        objectId: module.id,
                      });
                    }}
                    onEditDocument={async ({ file }) => {
                      if (!module?.id) return;
                      await handleEditDocument({
                        file,
                        fieldId: documentField.id,
                        model: moduleTypeModel[moduleType],
                        objectId: module.id,
                      });
                    }}
                    onChangeDocumentInfo={(date, { document, key }) => {
                      if (!module?.id) return;
                      handleUpdateDate(date, {
                        key,
                        document,
                        model: moduleTypeModel[moduleType],
                        objectId: module.id,
                      });
                    }}
                  />
                ))}
          </Dynamics.Group>
        ))}
      </Dynamics.Tab>

      <Box
        sx={{
          width: '100%',
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          justifyContent: 'flex-end',
          gap: 2,
          mt: 4,
          mb: 2,
        }}
      >
        {user?.membership?.company.subscriptions[0].plan
          .is_customer_portal_available && (
          <>
            <Button
              onClick={handleSendPortalAccess}
              variant="outlined"
              startIcon={<SendOutlined />}
            >
              {t('Enviar acesso ao Portal do Cliente')}
            </Button>
            <Button
              component={NextLink}
              href={`${ROUTES.customer_portal}/?module=${moduleType}&id=${module?.id}&key=${module?.key}`}
              target="_blank"
              variant="outlined"
              sx={{
                '& .MuiButton-icon': { margin: 0 },
                minWidth: 'fit-content',
              }}
              startIcon={<RemoveRedEyeOutlined />}
            />
          </>
        )}

        <Button
          onClick={handleClickDownload}
          variant="outlined"
          startIcon={<DownloadOutlined />}
        >
          {t('Baixar todos arquivos')}
        </Button>

        <Button
          onClick={handleSaveDocuments}
          disabled={isSubmitting}
          loading={isSubmitting}
          variant="contained"
          sx={{ minWidth: '140px' }}
        >
          {t('Salvar')}
        </Button>
      </Box>
    </Box>
  );
};

export function DescriptionTooltip({ title }: { title: string }) {
  const [open, setOpen] = useState(false);

  const handleClose = () => setOpen(false);
  const handleOpen = () => setOpen(true);

  return (
    <Tooltip
      title={title}
      open={open}
      onOpen={handleOpen}
      onClose={handleClose}
    >
      <IconButton size="small" sx={{ padding: '2px' }} onClick={handleOpen}>
        <InfoOutlined sx={{ color: 'text.primary' }} />
      </IconButton>
    </Tooltip>
  );
}

type StatusPallete = Record<
  DocumentStatusEnum,
  { background: string; color: string }
>;

export function DocumentStatus({ status }: { status: DocumentStatusEnum }) {
  const { t } = useTranslation();

  const optionsLabels: Record<DocumentStatusEnum, string> = {
    [DocumentStatusEnum.Delivered]: t('Entregue'),
    [DocumentStatusEnum.Dismissed]: t('Dispensado'),
    [DocumentStatusEnum.Pending]: t('Pendente'),
  };

  const palette: StatusPallete = {
    [DocumentStatusEnum.Delivered]: {
      background: '#3cac6f33',
      color: '#3cac6f',
    },
    [DocumentStatusEnum.Dismissed]: {
      background: '#f2f2f2',
      color: 'text.secondary',
    },
    [DocumentStatusEnum.Pending]: { background: '#E77E1E33', color: '#E77E1E' },
  };

  return (
    <Box
      sx={{
        backgroundColor: palette[status].background,
        color: palette[status].color,
        borderRadius: '100px',
        px: 2,
        py: 0.5,
      }}
    >
      <Typography sx={{ fontSize: '14px', color: palette[status].color }}>
        {optionsLabels[status]}
      </Typography>
    </Box>
  );
}

interface IModuleDocumentRequirement {
  dynamicField: DynamicFieldOption;
  onChange: (field: DynamicFieldOption, checked: boolean) => void;
}

export const ModuleDocumentRequirement = memo(
  (props: IModuleDocumentRequirement) => {
    const { dynamicField, onChange } = props;
    const { module } = useModulesForm();

    const id = dynamicField.id;
    const isRequired = Boolean(
      module?.required_dynamic_fields?.some((f) => f.id === id),
    );
    const isUnrequired = Boolean(
      module?.unrequired_dynamic_fields?.some((f) => f.id === id),
    );

    const value = isRequired
      ? true
      : isUnrequired
        ? false
        : dynamicField.is_required;

    return (
      <Box display="flex" alignItems="center" justifyContent="center">
        <IOSSwitch
          checked={value}
          onChange={(_, checked) => onChange(dynamicField, checked)}
        />
      </Box>
    );
  },
);
ModuleDocumentRequirement.displayName = 'ModuleDocumentRequirement';

export function getFieldDocument(
  dynamicFieldId: number,
  documents: IModuleDocument[] = [],
): IModuleDocument | null {
  let mostRecent: IModuleDocument | null = null;

  documents.forEach((doc) => {
    if (doc.dynamic_field.id === dynamicFieldId) {
      if (
        !mostRecent ||
        new Date(doc.created_at).getTime() >
          new Date(mostRecent.created_at).getTime()
      ) {
        mostRecent = doc;
      }
    }
  });

  return mostRecent;
}

type ModuleRequirement = {
  unrequired_dynamic_fields?: IModule['unrequired_dynamic_fields'];
  required_dynamic_fields?: IModule['required_dynamic_fields'];
};

export function getFieldStatus(
  { id, is_required }: DynamicFieldOption,
  document: IModuleDocument | ICustomerDocument | null,
  module: ModuleRequirement | null,
): DocumentStatusEnum {
  if (document?.file) return DocumentStatusEnum.Delivered;

  const { unrequired_dynamic_fields, required_dynamic_fields } = module ?? {};

  const isInUnrequired = Boolean(
    unrequired_dynamic_fields?.some((f) => f.id === id),
  );
  const isInRequired = Boolean(
    required_dynamic_fields?.some((f) => f.id === id),
  );

  const isRequired = !isInUnrequired && (isInRequired || is_required);

  if (isRequired) return DocumentStatusEnum.Pending;

  return DocumentStatusEnum.Dismissed;
}

export default memo(DocumentsTab);
