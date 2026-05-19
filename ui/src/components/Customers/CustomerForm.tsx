'use client';

import React, { SyntheticEvent, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useRouter } from 'next/navigation';

import DynamicField from '@/components/Dynamics/DynamicField';
import { useAuth } from '@/contexts/AuthContext';
import { useLoading } from '@/contexts/LoadingContext';
import useFirstDataFetch from '@/hooks/useFirstDataFetch';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import {
  Customer,
  CustomerWithSimpleField,
  ICustomerDocument,
} from '@/types/api/customers';
import {
  DynamicFieldOption,
  DynamicFieldTab,
} from '@/types/api/dynamicFieldTabs';
import { validateFile } from '@/utils';
import { ALLOWED_FILE_TYPES, ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { hasFullPermissions, hasPermission } from '@/utils/permissions';
import {
  AddCircleOutline,
  EditOutlined,
  ExpandMore,
} from '@mui/icons-material';
import { TabContext, TabList } from '@mui/lab';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Skeleton,
  Tab,
  Typography,
  Table,
  TableBody,
  TableRow,
  TableCell,
  IconButton,
  Link,
  useMediaQuery,
} from '@mui/material';
import Grid from '@mui/material/Grid2';

interface ICustomerFormProps {
  customerId?: string | null;
  onSuccess?: (customer: CustomerWithSimpleField) => void;
  initialFormData?: Record<string, string>;
  fixedButton?: boolean;
}

const CustomerForm = (props: ICustomerFormProps) => {
  const {
    customerId = null,
    onSuccess,
    initialFormData,
    fixedButton = false,
  } = props;
  const { t } = useTranslation();
  const { setIsLoading } = useLoading();
  const router = useRouter();
  const { user } = useAuth();
  const mdDown = useMediaQuery((theme) => theme.breakpoints.down('md'));

  const isEditingCustomer = Boolean(customerId);

  const [dynamicFieldTabs] = useFirstDataFetch<DynamicFieldTab[]>({
    url: `/api/dynamic_field_tabs/?module=customers`,
  });

  const allDynamicFields = (dynamicFieldTabs || []).flatMap((tab) => [
    ...tab.no_groups_dynamic_fields,
    ...tab.groups.flatMap((g) => g.fields),
  ]);

  const [userRegistrationOption, setUserRegistrationOption] =
    useState<string>('');
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const [fileFieldId, setFileFieldId] = useState<string | null>(null);
  const [documentsByField, setDocumentsByField] = useState<
    Record<string, any[]>
  >({});

  const handleFieldChange = (name: string, value: any) => {
    setErrors((prev) => ({ ...prev, [name]: '' }));
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleChange = (_: SyntheticEvent, newValue: string) => {
    setUserRegistrationOption(newValue);
  };

  const isDateType = (field: DynamicFieldOption) =>
    ['date', 'datetime', 'time'].includes(field.type);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    let newErrors: Record<string, string> = {};

    Object.entries(formData).forEach(([fieldId, value]) => {
      const field = dynamicFieldTabs
        ?.flatMap((tab) => [
          ...tab.no_groups_dynamic_fields,
          ...(tab.groups?.flatMap((group) => group.fields) || []),
        ])
        .find((f) => String(f.id) === fieldId);

      if (field && isDateType(field) && value) {
        const date = new Date(value);
        if (!isNaN(date.getTime())) {
          if (field.type === 'date') {
            formData[fieldId] = date.toISOString().split('T')[0];
          } else if (field.type === 'time') {
            formData[fieldId] = date
              .toISOString()
              .split('T')[1]
              .substring(0, 8);
          } else {
            formData[fieldId] = date.toISOString();
          }
        }
      }
    });

    dynamicFieldTabs?.forEach((tab) => {
      if (['Documentos'].includes(tab.name)) return;

      tab.no_groups_dynamic_fields.forEach((field) => {
        if (
          field.is_active &&
          field.is_required &&
          (!formData[field.id] || formData[field.id] === '')
        ) {
          newErrors[field.id] = t('Campo obrigatório');
        }
      });
      tab.groups?.forEach((group) => {
        group.fields.forEach((field) => {
          if (
            field.is_active &&
            field.is_required &&
            (!formData[field.id] || formData[field.id] === '')
          ) {
            newErrors[field.id] = t('Campo obrigatório');
          }
        });
      });
    });

    if (Object.keys(newErrors).length) {
      const tabsWithErrors: string[] = [];
      dynamicFieldTabs?.forEach((tab) => {
        const hasErrorInNoGroup = tab.no_groups_dynamic_fields.some(
          (field) => field.is_active && newErrors[field.id],
        );
        const hasErrorInGroups = tab.groups?.some((group) =>
          group.fields.some((field) => field.is_active && newErrors[field.id]),
        );
        if (hasErrorInNoGroup || hasErrorInGroups) {
          tabsWithErrors.push(tab.name);
        }
      });
      Toast(
        'error',
        t('Existem campos sem preencher na aba(s): ') +
          tabsWithErrors.join(', '),
      );
      setErrors(newErrors);
      setIsSubmitting(false);
      return;
    }

    const dynamicValues = Object.entries(formData)
      .filter(([, value]) => Boolean(value))
      .map(([fieldId, value]) => {
        const field = allDynamicFields.find(({ id }) => id === Number(fieldId));

        if (
          field?.type === 'date' &&
          typeof value === 'string' &&
          value.includes('T')
        ) {
          return { field: fieldId, value: value.split('T')[0] };
        }

        return { field: fieldId, value };
      });
    const payload = { dynamic_values: dynamicValues };

    const [customer, submitError] = await handleErrorAsync(async () => {
      if (isEditingCustomer) {
        const url = `/api/customers/${customerId}/`;
        const { data } = await api.put<CustomerWithSimpleField>(url, payload);

        return data;
      }

      const { data } = await api.post<CustomerWithSimpleField>(
        `/api/customers/`,
        payload,
      );

      return data;
    });

    if (submitError) {
      Toast('error', submitError.message);
      setIsSubmitting(false);
      return;
    }

    const msg = isEditingCustomer
      ? t('Cliente atualizado com sucesso!')
      : t('Cliente criado com sucesso!');

    Toast('success', msg);

    setIsSubmitting(false);

    if (onSuccess) {
      onSuccess(customer);
    } else if (!isEditingCustomer) {
      router.push(`${ROUTES.customers.edit}?id=${customer.id}`);
    }
  };

  useEffect(() => {
    if (isEditingCustomer) {
      setFormData((prev) => ({ ...prev, ...initialFormData }));
    } else if (dynamicFieldTabs && dynamicFieldTabs.length) {
      const fieldsWithDefaultValues = (dynamicFieldTabs || []).reduce(
        (acc: Record<number, unknown>, tab) => {
          const mapFieldDefaultValue = (field: DynamicFieldOption) => {
            if (!field.default_value) return;
            acc[field.id] = field.default_value;
          };

          tab.no_groups_dynamic_fields.forEach(mapFieldDefaultValue);
          tab.groups.forEach((g) => g.fields.forEach(mapFieldDefaultValue));
          return acc;
        },
        {},
      );

      setFormData((prev) => ({
        ...prev,
        ...fieldsWithDefaultValues,
        ...initialFormData,
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dynamicFieldTabs]);

  useEffect(() => {
    if (!isEditingCustomer) return;

    async function fetchCustomerData() {
      const [customer, error] = await handleErrorAsync(async () => {
        const url = `/api/customers/${customerId}/`;
        const { data } = await api.get<Customer>(url);
        return data;
      });

      if (error) {
        Toast('error', error.message);
        return;
      }

      const customerValues = customer.dynamic_values.reduce(
        (acc: Record<number, unknown>, { field, value }) => {
          acc[field.id] = value;
          return acc;
        },
        {},
      );

      setFormData((prev) => ({ ...prev, ...customerValues }));

      if (Array.isArray(customer.documents)) {
        const docsByField = customer.documents.reduce(
          (acc: Record<number, Array<ICustomerDocument>>, doc) => {
            const fieldId = doc.dynamic_field?.id;

            if (fieldId) {
              if (!acc[fieldId]) acc[fieldId] = [];
              acc[fieldId].push(doc);
            }

            return acc;
          },
          [],
        );

        setDocumentsByField(docsByField);
      }
    }

    (async () => await fetchCustomerData())();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerId, initialFormData]);

  const handleSendFile = async (
    eventOrDocId: React.ChangeEvent<HTMLInputElement> | number,
    action: 'upload' | 'edit' | 'delete' = 'upload',
  ) => {
    if (!isEditingCustomer) return;

    setIsLoading(true);

    if (action === 'delete' && typeof eventOrDocId === 'number') {
      const docId = eventOrDocId;
      const [_, error] = await handleErrorAsync(async () => {
        return await api.delete(`/api/documents/${docId}/`);
      });
      if (error) {
        Toast('error', error?.message || t('Erro ao excluir arquivo'));
      } else {
        Toast('success', t('Arquivo excluído com sucesso!'));
        setDocumentsByField((prev) => {
          const updated = { ...prev };
          for (const key in updated) {
            updated[key] = updated[key].filter((doc) => doc.id !== docId);
          }
          return updated;
        });
      }
      setIsLoading(false);
      return;
    }

    if (
      (action === 'upload' || action === 'edit') &&
      typeof eventOrDocId !== 'number'
    ) {
      const event = eventOrDocId;
      const file = event.target.files?.[0];
      if (file && fileFieldId) {
        const [response, error] = await handleErrorAsync(async () => {
          const validatedFile = validateFile(file, {
            allowedTypes: ALLOWED_FILE_TYPES,
          });
          const formDataUpload = new FormData();
          formDataUpload.append('file', validatedFile);
          formDataUpload.append('model', 'customer');
          formDataUpload.append('object_id', String(customerId));
          formDataUpload.append('dynamic_field', String(fileFieldId));

          return await api.post('/api/documents/', formDataUpload, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
        });

        if (error) {
          Toast('error', error?.message || t('Erro ao enviar arquivo'));
          setIsLoading(false);
          return;
        }

        setFormData((prev) => ({ ...prev, [fileFieldId]: response.data.id }));
        setDocumentsByField((prev) => {
          const updated = { ...prev };

          let newDocs = [];

          if (action === 'edit' && event.target.dataset.docId) {
            const docId = event.target.dataset.docId;
            if (updated[fileFieldId]) {
              updated[fileFieldId] = updated[fileFieldId].filter(
                (doc) => String(doc.id) !== String(docId),
              );
            }
          }
          if (!updated[fileFieldId]) updated[fileFieldId] = [];

          newDocs = [...updated[fileFieldId], response.data];

          const latestDoc = newDocs.reduce((latest, doc) => {
            if (!latest) return doc;
            return new Date(doc.created_at) > new Date(latest.created_at)
              ? doc
              : latest;
          }, null);

          updated[fileFieldId] = latestDoc ? [latestDoc] : [];

          return updated;
        });
        Toast('success', t('Arquivo enviado com sucesso!'));
        setIsLoading(false);
        event.target.value = '';
      }
    }
    setIsLoading(false);
  };

  function DocumentTable({ field }: { field: DynamicFieldOption }) {
    return (
      <Table>
        <TableBody>
          <TableRow>
            <TableCell sx={{ verticalAlign: 'middle', width: '33%', p: 1 }}>
              {field.name}
            </TableCell>
            <TableCell
              align="center"
              sx={{ verticalAlign: 'middle', width: '33%', p: 1 }}
            >
              {Array.isArray(documentsByField[field.id]) &&
              documentsByField[field.id].length > 0 ? (
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                  }}
                >
                  {documentsByField[field.id].map((doc) => (
                    <Box
                      key={doc.id}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 0.5,
                      }}
                    >
                      <Typography
                        component={Link}
                        href={doc.file}
                        variant="body2"
                        target="_blank"
                        rel="noopener noreferrer"
                        sx={{
                          textDecoration: 'underline',
                          color: 'primary.main',
                          marginRight: 2,
                          maxWidth: '300px',
                          display: 'inline-block',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {doc.file.split('/').pop()}
                      </Typography>
                      <IconButton
                        onClick={() => {
                          setFileFieldId(String(field.id));
                          if (inputRef.current) {
                            inputRef.current.dataset.docId = doc.id;
                          }
                          inputRef.current?.click();
                        }}
                        sx={{ p: 0.5 }}
                      >
                        <EditOutlined />
                      </IconButton>
                    </Box>
                  ))}
                </Box>
              ) : (
                <Button
                  onClick={() => {
                    setFileFieldId(String(field.id));
                    if (inputRef.current) {
                      delete inputRef.current.dataset.docId;
                    }
                    inputRef.current?.click();
                  }}
                  variant="outlined"
                  startIcon={<AddCircleOutline />}
                  sx={{
                    textTransform: 'none',
                    width: mdDown ? '100%' : 'auto',
                    minHeight: '24px',
                  }}
                >
                  Anexar
                </Button>
              )}
            </TableCell>
            <TableCell
              align="right"
              sx={{ verticalAlign: 'middle', width: '33%', p: 1 }}
            >
              {Array.isArray(documentsByField[field.id]) &&
                documentsByField[field.id].length > 0 && (
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      justifyContent: 'flex-end',
                    }}
                  >
                    {documentsByField[field.id].map((doc) => (
                      <Box
                        key={doc.id}
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 0.5,
                        }}
                      >
                        {doc.created_at && (
                          <Typography
                            variant="caption"
                            sx={{
                              minWidth: 'fit-content',
                            }}
                          >
                            {new Date(doc.created_at).toLocaleDateString()}
                          </Typography>
                        )}
                      </Box>
                    ))}
                  </Box>
                )}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
  }

  function DocumentCard({ field }: { field: DynamicFieldOption }) {
    const docs = documentsByField[field.id] || [];
    return (
      <Box
        sx={{
          border: '1px solid #E0E0E0',
          borderRadius: '12px',
          p: 2,
          mb: 2,
          display: 'flex',
          flexDirection: 'column',
          gap: 1,
        }}
      >
        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          {field.name}
        </Typography>
        {docs.length > 0 ? (
          docs.map((doc) => (
            <Box key={doc.id}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography
                  component={Link}
                  href={doc.file}
                  variant="body2"
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{
                    textDecoration: 'underline',
                    color: 'primary.main',
                    marginRight: 2,
                    maxWidth: '300px',
                    display: 'inline-block',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {doc.file.split('/').pop()}
                </Typography>
                <IconButton
                  onClick={() => {
                    setFileFieldId(String(field.id));
                    if (inputRef.current) {
                      inputRef.current.dataset.docId = doc.id;
                    }
                    inputRef.current?.click();
                  }}
                  sx={{ p: 0.5 }}
                >
                  <EditOutlined />
                </IconButton>
                {/* <IconButton
                  onClick={() => handleSendFile(doc.id, 'delete')}
                  sx={{ p: 0.5 }}
                >
                  <DeleteOutlined />
                </IconButton> */}
              </Box>
              {doc.created_at && (
                <Typography
                  variant="caption"
                  sx={{ color: 'text.secondary', mt: 0.5, fontStyle: 'italic' }}
                >
                  Data anexo: {new Date(doc.created_at).toLocaleDateString()}
                </Typography>
              )}
            </Box>
          ))
        ) : (
          <Button
            onClick={() => {
              setFileFieldId(String(field.id));
              if (inputRef.current) {
                delete inputRef.current.dataset.docId;
              }
              inputRef.current?.click();
            }}
            variant="outlined"
            startIcon={<AddCircleOutline />}
            sx={{
              textTransform: 'none',
              width: '100%',
              minHeight: '24px',
            }}
          >
            Anexar
          </Button>
        )}
      </Box>
    );
  }

  function renderField(field: DynamicFieldOption): JSX.Element | null {
    const errorMessage = errors[field.id];

    if (field.type === 'document') {
      return (
        <Grid size={{ xs: 12, md: field.columns_count * 4 }}>
          {mdDown ? (
            <DocumentCard field={field} />
          ) : (
            <DocumentTable field={field} />
          )}

          <input
            className="sr-only"
            type="file"
            ref={inputRef}
            onChange={(e) => {
              if (e.target.dataset.docId) {
                handleSendFile(e, 'edit');
                delete e.target.dataset.docId;
              } else {
                handleSendFile(e, 'upload');
              }
            }}
            accept={Object.values(ALLOWED_FILE_TYPES).join(', ')}
          />
        </Grid>
      );
    }
    return (
      <DynamicField
        dynamicField={field}
        value={formData[field.id]}
        error={Boolean(errorMessage)}
        helperText={errorMessage}
        onChange={(val) => handleFieldChange(String(field.id), val ?? '')}
      />
    );
  }

  function renderTabContent() {
    const selectedTab = dynamicFieldTabs?.find(
      (tab) => String(tab.id) === userRegistrationOption,
    );

    const isDocumentTab = selectedTab?.name === 'Documentos';

    if (!selectedTab) return null;

    const noGroupFields = selectedTab.no_groups_dynamic_fields ?? [];
    const groups = selectedTab.groups ?? [];

    return (
      <>
        {noGroupFields.length > 0 || groups.length > 0
          ? noGroupFields
              .filter((field) => field.is_active)
              .map((field) => (
                <React.Fragment key={field.id}>
                  {renderField(field)}
                </React.Fragment>
              ))
          : !isDocumentTab && (
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {t(
                  'Ainda não existem campos cadastrados para a aba selecionada',
                )}
              </Typography>
            )}
        {groups &&
          groups.map((group) => (
            <Grid size={12} key={group.id} sx={{ mt: 2 }}>
              <Accordion
                defaultExpanded
                disableGutters
                elevation={0}
                sx={{ '&:before': { display: 'none' } }}
              >
                <AccordionSummary
                  expandIcon={<ExpandMore color="primary" />}
                  sx={{
                    flexDirection: 'row-reverse',
                    p: 0,
                    '.MuiAccordionSummary-content': {
                      justifyContent: 'space-between',
                      m: '0',
                      alignItems: 'center',
                    },
                  }}
                >
                  <Typography color="primary" variant="subtitle2">
                    {group.name}
                  </Typography>
                </AccordionSummary>
                <AccordionDetails sx={{ p: 0 }}>
                  <Grid container spacing={isDocumentTab ? 0 : 4}>
                    {isDocumentTab && !mdDown && (
                      <Box
                        display="flex"
                        justifyContent="space-between"
                        width="100%"
                        sx={{ borderBottom: '1px solid #E0E0E0', p: 1 }}
                      >
                        <Typography color="text.secondary" variant="caption">
                          Documentação
                        </Typography>
                        <Typography
                          sx={{ pr: 3 }}
                          color="text.secondary"
                          variant="caption"
                        >
                          Anexos
                        </Typography>
                        <Typography color="text.secondary" variant="caption">
                          Data anexo
                        </Typography>
                      </Box>
                    )}
                    {group.fields.length > 0 ? (
                      group.fields
                        .filter((field) => field.is_active)
                        .map((field) => (
                          <React.Fragment key={field.id}>
                            {renderField(field)}
                          </React.Fragment>
                        ))
                    ) : (
                      <Typography
                        variant="body2"
                        sx={{ color: 'text.secondary' }}
                      >
                        {t(
                          'Ainda não existem campos cadastrados para o agrupador selecionado',
                        )}
                      </Typography>
                    )}
                  </Grid>
                </AccordionDetails>
              </Accordion>
            </Grid>
          ))}
      </>
    );
  }

  useEffect(() => {
    if (!userRegistrationOption && dynamicFieldTabs?.length) {
      setUserRegistrationOption(String(dynamicFieldTabs[0].id));
    }
  }, [dynamicFieldTabs, userRegistrationOption]);

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        height: '100%',
      }}
    >
      <TabContext value={userRegistrationOption}>
        <Box>
          {userRegistrationOption ? (
            <TabList
              variant="scrollable"
              scrollButtons="auto"
              onChange={handleChange}
              sx={{
                '& .MuiTabs-flexContainer': {
                  gap: '12px',
                },
                '& .MuiTabScrollButton-root:first-of-type': {
                  opacity: 1,
                },
              }}
            >
              {dynamicFieldTabs?.map((tab) => (
                <Tab
                  key={tab.id}
                  sx={{ textTransform: 'none', color: '#49454F' }}
                  label={tab.name}
                  value={String(tab.id)}
                  disabled={tab.name === 'Documentos' && !isEditingCustomer}
                />
              ))}
            </TabList>
          ) : (
            <Skeleton
              sx={{ bgcolor: 'background.default' }}
              animation="wave"
              variant="rectangular"
              height={40}
              width="100%"
            />
          )}
        </Box>
        <Box
          sx={{
            height: 'calc(100% - 100px)',
            overflowY: 'auto',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
            '&::-webkit-scrollbar': { display: 'none' },
          }}
        >
          {userRegistrationOption ? (
            <Box
              component="form"
              onSubmit={handleSubmit}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                flex: 1,
                gap: 2,
              }}
            >
              <Box sx={[fixedButton && { mb: 'calc(88px + 16px)' }]}>
                <Grid container rowSpacing={4} columnSpacing={4}>
                  {renderTabContent()}
                </Grid>

                {dynamicFieldTabs?.find(
                  (tab) => String(tab.id) === userRegistrationOption,
                )?.name !== 'Documentos' && (
                  <Box
                    sx={[
                      {
                        width: '100%',
                        display: 'flex',
                        justifyContent: { xs: 'center', sm: 'flex-end' },
                      },
                      !fixedButton && {
                        textTransform: 'none',
                        float: 'right',
                        my: 6,
                      },
                      fixedButton && {
                        position: 'absolute',
                        bottom: 0,
                        right: 0,
                        p: 3,
                        backgroundColor: 'background.paper',
                        zIndex: 1,
                        borderRadius: { md: '0 0 14px 14px' },
                        boxShadow: '0px 0px 10px rgba(0, 0, 0, 0.2)',
                      },
                    ]}
                  >
                    <Button
                      variant="contained"
                      type="submit"
                      sx={{ width: { xs: '100%', md: '190px' } }}
                      fullWidth
                      disabled={
                        isSubmitting ||
                        !!(
                          user &&
                          !hasFullPermissions(user) &&
                          user &&
                          !hasPermission(user, 'add_customer')
                        )
                      }
                      loading={isSubmitting}
                    >
                      {t('Salvar')}
                    </Button>
                  </Box>
                )}
              </Box>
            </Box>
          ) : (
            <Skeleton
              sx={{ bgcolor: 'background.default' }}
              animation="wave"
              variant="rectangular"
              height={300}
              width="100%"
            />
          )}
        </Box>
      </TabContext>
    </Box>
  );
};

export default CustomerForm;
