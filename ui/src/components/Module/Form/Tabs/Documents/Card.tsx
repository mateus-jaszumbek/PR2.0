'use client';

import { memo } from 'react';
import { useTranslation } from 'react-i18next';

import {
  ModuleDocumentRequirement,
  DescriptionTooltip,
  DocumentStatus,
  getFieldStatus,
} from '@/components/Module/Form/Tabs/Documents';
import AttachButton, {
  FileHandlerParams,
} from '@/components/Module/Form/Tabs/Documents/AttachButton';
import DocumentDateField from '@/components/Module/Form/Tabs/Documents/DocumentDateField';
import { useModulesForm } from '@/contexts/Module/ModuleForm';
import { ICustomerDocument } from '@/types/api/customers';
import { DynamicFieldOption } from '@/types/api/dynamicFieldTabs';
import { IModuleDocument } from '@/types/api/module';
import { Box, Typography } from '@mui/material';

interface IDocumentCardProps<Document extends IModuleDocument> {
  dynamicField: DynamicFieldOption;
  document: Document | null;
  onEditDocument: (params: Pick<FileHandlerParams, 'file'>) => Promise<void>;
  onAttachDocument: (params: Pick<FileHandlerParams, 'file'>) => Promise<void>;
  onChangeDocumentInfo: (
    date: Date | null,
    params: {
      key: 'expires_at' | 'issued_at';
      document: IModuleDocument | ICustomerDocument | null;
    },
  ) => void;
  onRequirementChange: (
    dynamicField: DynamicFieldOption,
    checked: boolean,
  ) => void;
}

const DocumentCard = <D extends IModuleDocument>(
  props: IDocumentCardProps<D>,
) => {
  const {
    dynamicField,
    document,
    onAttachDocument,
    onEditDocument,
    onChangeDocumentInfo,
    onRequirementChange,
  } = props;

  const { t } = useTranslation();
  const { changedDocuments, changedDocumentsErrors, module } = useModulesForm();

  const updatedValues = document && {
    expires_at:
      changedDocuments[document.id]?.expires_at ||
      (document.expires_at && new Date(document.expires_at)),
    issued_at:
      changedDocuments[document.id]?.issued_at ||
      (document.issued_at && new Date(document.issued_at)),
  };

  const errors = document && {
    issued_at: changedDocumentsErrors[document.id]?.issued_at,
    expires_at: changedDocumentsErrors[document.id]?.expires_at,
  };

  return (
    <Box
      display="flex"
      flexDirection="column"
      gap={2.25}
      sx={{
        width: '100%',
        border: '1px solid #0000001A',
        borderRadius: 3,
        p: 2,
      }}
    >
      <Box
        display="flex"
        alignItems="center"
        justifyContent="space-between"
        gap={1}
      >
        <Box display="flex" alignItems="center" gap={0.5} flex={1}>
          <Typography variant="body2" sx={{ wordBreak: 'break-word' }}>
            {dynamicField.name}
          </Typography>

          <DescriptionTooltip title="description" />
        </Box>

        <Box flex={0.5} display="flex" justifyContent="flex-end">
          <DocumentStatus
            status={getFieldStatus(dynamicField, document, module)}
          />
        </Box>
      </Box>

      <Box display="flex" flexDirection="column" gap={0.5}>
        <Box
          display="flex"
          gap={0.75}
          justifyContent="space-between"
          alignItems="center"
        >
          <Typography variant="body2" color="text.secondary">
            {t('Data emissão')}:
          </Typography>

          <DocumentDateField
            sx={{ maxWidth: '40%' }}
            onChange={(date) =>
              onChangeDocumentInfo(date, { document, key: 'issued_at' })
            }
            value={updatedValues?.issued_at || null}
            error={!!errors?.issued_at}
            helperText={errors?.issued_at}
            disabled={!document}
          />
        </Box>

        <Box
          display="flex"
          gap={0.75}
          justifyContent="space-between"
          alignItems="center"
        >
          <Typography variant="body2" color="text.secondary">
            {t('Data validade')}:
          </Typography>

          <DocumentDateField
            sx={{ maxWidth: '40%' }}
            onChange={(date) =>
              onChangeDocumentInfo(date, { document, key: 'expires_at' })
            }
            value={updatedValues?.expires_at || null}
            error={!!errors?.expires_at}
            helperText={errors?.expires_at}
            disabled={!document}
            hiddenBackground
          />
        </Box>
      </Box>

      <AttachButton
        document={document}
        onAttachDocument={async ({ file }) => await onAttachDocument({ file })}
        onEditDocument={async ({ file }) => await onEditDocument({ file })}
      />

      <Box display="flex" justifyContent="flex-end" alignItems="center" gap={2}>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ fontStyle: 'italic' }}
        >
          {t('Obrigatório')}
        </Typography>

        <ModuleDocumentRequirement
          dynamicField={dynamicField}
          onChange={onRequirementChange}
        />
      </Box>
    </Box>
  );
};

export default memo(DocumentCard);
