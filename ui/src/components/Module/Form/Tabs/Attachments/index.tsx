'use client';

import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import NextLink from 'next/link';

import CustomDataGrid from '@/components/CustomDataGrid';
import { ColumnSettings } from '@/components/CustomDataGrid/util';
import AddAttachmentModal from '@/components/Module/Form/Tabs/Attachments/Add';
import AttachmentCard from '@/components/Module/Form/Tabs/Attachments/Card';
import AttachmentsGrid from '@/components/Module/Form/Tabs/Attachments/Grid';
import { useAuth } from '@/contexts/AuthContext';
import { useLoading } from '@/contexts/LoadingContext';
import { useModulesForm } from '@/contexts/Module/ModuleForm';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { ICustomerDocument } from '@/types/api/customers';
import { IModuleDocument } from '@/types/api/module';
import { formatShortDate, getFileNameFromURL } from '@/utils';
import { handleErrorAsync } from '@/utils/handlers';
import { Add, Close, DownloadOutlined } from '@mui/icons-material';
import {
  Box,
  Button,
  Fab,
  IconButton,
  Link,
  Skeleton,
  Typography,
  useMediaQuery,
} from '@mui/material';

const AttachmentsTab = () => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const mdUp = useMediaQuery((theme) => theme.breakpoints.up('md'));
  const [openAdd, setOpenAdd] = useState(false);

  const {
    module,
    moduleType,
    attachments,
    isFetchingAttachments,
    setAttachments,
    customerPersonalDataGroup,
    downloadAllModuleAttachments,
  } = useModulesForm();

  const { setIsLoading } = useLoading();

  const deleteAttachment = async (attachmentId: number) => {
    setIsLoading(true);
    const [, error] = await handleErrorAsync(async () => {
      await api.delete(`/api/${moduleType}_attachments/${attachmentId}/`);
    }).finally(() => setIsLoading(false));

    if (error) {
      Toast('error', error.message);
      return;
    }

    setAttachments((prev) => {
      if (!prev) return prev;
      return prev.filter(({ id }) => id !== attachmentId);
    });
    Toast('success', t('O anexo foi deletado com sucesso.'));
  };

  const hasAttachments = (attachments?.length || 0) > 0;
  const hasDocumentsAttached = (module?.documents?.length || 0) > 0;
  const hasCustomersDocumentsAttached = !!module?.customers?.some(
    (customer) => customer.documents.length > 0,
  );

  const hasAnyAttachment =
    hasAttachments || hasDocumentsAttached || hasCustomersDocumentsAttached;

  const customersWithPersonalDataDocuments = useMemo(
    () =>
      module?.customers?.filter((c) =>
        c.documents.some((document) =>
          customerPersonalDataGroup?.fields.some(
            (field) => field.id === document.dynamic_field.id,
          ),
        ),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [module?.customers],
  );

  const moduleDocumentsConfig: ColumnSettings<IModuleDocument> = {
    dynamic_field: {
      label: t('Documentação'),
      cell: { sx: { width: '60%' } },
      customRender: (field) => field.name,
    },
    created_at: {
      label: t('Data inclusão'),
      cell: { sx: { width: '15%' } },
      customRender: (date) => formatShortDate(date, user?.language_preference),
    },
    file: {
      label: t('Anexos'),
      customRender: (value) => (
        <Box sx={{ maxWidth: '250px' }}>
          <FileName href={value} />
        </Box>
      ),
    },
  };

  const getCustomersDocumentsConfig = (
    customerName: string,
  ): ColumnSettings<ICustomerDocument> => ({
    ...moduleDocumentsConfig,
    dynamic_field: {
      label: `${t('Documentos pessoais')} - ${customerName}`,
      cell: { sx: { width: '60%' } },
      customRender: (field) => field.name,
    },
  });

  const handleClickDownload = async () => {
    setIsLoading(true);
    await downloadAllModuleAttachments();
    setIsLoading(false);
  };

  return (
    <Box
      gap={2}
      display="flex"
      flexDirection="column"
      sx={{ width: '100%', height: '100%' }}
    >
      {isFetchingAttachments && <AttachmentsSkeleton />}

      {!isFetchingAttachments && (
        <>
          <Box flex={1} display="flex" flexDirection="column" gap={2}>
            <Box
              display="flex"
              justifyContent={
                !attachments?.length ? 'space-between' : 'flex-end'
              }
            >
              {!hasAnyAttachment && (
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {t('Ainda não existem anexos cadastrados.')}
                </Typography>
              )}

              {!hasAttachments &&
                (hasDocumentsAttached || hasCustomersDocumentsAttached) && (
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {t('Apenas documentos estão anexados no momento.')}
                  </Typography>
                )}

              {mdUp && (
                <Button
                  onClick={() => setOpenAdd(true)}
                  variant="contained"
                  startIcon={<Add />}
                  sx={{ width: 'fit-content', alignSelf: 'flex-end' }}
                >
                  {t('Novo anexo')}
                </Button>
              )}
            </Box>

            {mdUp && (
              <>
                {attachments && attachments.length > 0 && (
                  <AttachmentsGrid
                    attachments={attachments}
                    onRemove={deleteAttachment}
                  />
                )}

                {module?.documents && module.documents.length > 0 && (
                  <CustomDataGrid
                    data={module.documents}
                    columnsSettings={moduleDocumentsConfig}
                  />
                )}

                {customersWithPersonalDataDocuments?.map((customer) => (
                  <CustomDataGrid
                    key={customer.id}
                    data={customer.documents}
                    columnsSettings={getCustomersDocumentsConfig(customer.name)}
                  />
                ))}
              </>
            )}

            {!mdUp && (
              <>
                {(attachments?.length || 0) > 0 && (
                  <Box
                    sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
                  >
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ ml: 1, fontWeight: 500 }}
                    >
                      {t('Outros anexos')}
                    </Typography>

                    {attachments?.map((attachment) => (
                      <AttachmentCard
                        key={attachment.id}
                        createdAt={attachment.created_at}
                        file={attachment.file}
                        name={attachment.name}
                        onRemove={() => deleteAttachment(attachment.id)}
                      />
                    ))}
                  </Box>
                )}

                {module?.documents && module.documents.length > 0 && (
                  <Box
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                      mt: 2,
                    }}
                  >
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ ml: 1, fontWeight: 500 }}
                    >
                      {t('Documentação')}
                    </Typography>

                    {module.documents.map((document) => (
                      <AttachmentCard
                        key={document.id}
                        createdAt={document.created_at}
                        file={document.file}
                        name={document.dynamic_field.name}
                      />
                    ))}
                  </Box>
                )}

                {customersWithPersonalDataDocuments?.map((customer) => (
                  <Box
                    key={customer.id}
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                      mt: 2,
                    }}
                  >
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ ml: 1, fontWeight: 500 }}
                    >
                      {`${t('Documentos pessoais')} - ${customer.name}`}
                    </Typography>

                    {customer.documents.map((document) => (
                      <AttachmentCard
                        key={document.id}
                        createdAt={document.created_at}
                        file={document.file}
                        name={document.dynamic_field.name}
                      />
                    ))}
                  </Box>
                ))}
              </>
            )}
          </Box>

          <Button
            variant="outlined"
            onClick={handleClickDownload}
            startIcon={<DownloadOutlined />}
            sx={[
              { alignSelf: 'end', my: 2 },
              !mdUp && { width: '100%', mb: 2, mt: 10 },
            ]}
          >
            {t('Baixar todos arquivos')}
          </Button>

          {!mdUp && (
            <Box
              display="flex"
              flexDirection="column"
              gap={2}
              sx={{ position: 'absolute', bottom: 96, right: 32 }}
            >
              <Fab onClick={() => setOpenAdd(true)} color="primary">
                <Add />
              </Fab>
            </Box>
          )}
        </>
      )}

      <AddAttachmentModal open={openAdd} onClose={() => setOpenAdd(false)} />
    </Box>
  );
};

function AttachmentsSkeleton() {
  const skeletons = Array.from({ length: 8 }, (_, k) => k);

  return (
    <Box display="flex" flexDirection="column" gap={1.5}>
      {skeletons.map((skeletonNumber) => (
        <Skeleton key={skeletonNumber} variant="rectangular" height={40} />
      ))}
    </Box>
  );
}

interface IFileNameProps {
  href: string;
  onRemove?: () => void;
}

export function FileName({ href, onRemove }: IFileNameProps) {
  return (
    <Box display="flex" alignItems="center" justifyContent="space-between">
      <Link
        component={NextLink}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        variant="body2"
        sx={{
          overflowX: 'hidden',
          whiteSpace: 'nowrap',
          textOverflow: 'ellipsis',
        }}
      >
        {getFileNameFromURL(href)}
      </Link>

      {onRemove && (
        <IconButton
          onClick={onRemove}
          color="primary"
          size="small"
          sx={{ ml: 0.75 }}
        >
          <Close sx={{ fontSize: '18px' }} />
        </IconButton>
      )}
    </Box>
  );
}

export default AttachmentsTab;
