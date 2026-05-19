'use client';

import { memo } from 'react';
import { useTranslation } from 'react-i18next';

import {
  DocumentStatus,
  getFieldStatus,
} from '@/components/Module/Form/Tabs/Documents';
import AttachButton from '@/components/Module/Form/Tabs/Documents/AttachButton';
import { DynamicFieldOption } from '@/types/api/dynamicFieldTabs';
import { IModule, IModuleDocument } from '@/types/api/module';
import { Box, Typography } from '@mui/material';

type ModuleRequirement = {
  unrequired_dynamic_fields?: IModule['unrequired_dynamic_fields'];
  required_dynamic_fields?: IModule['required_dynamic_fields'];
};

export interface PortalDocumentCardProps {
  field: DynamicFieldOption;
  document: IModuleDocument | null;
  moduleRequirement: ModuleRequirement | null;
  onEditDocument: (params: { file: File }) => Promise<void>;
  onAttachDocument: (params: { file: File }) => Promise<void>;
}

const PortalDocumentCard = (props: PortalDocumentCardProps) => {
  const {
    field,
    document,
    moduleRequirement,
    onAttachDocument,
    onEditDocument,
  } = props;
  const { t } = useTranslation();

  const status = getFieldStatus(field, document, moduleRequirement);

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
        <Box
          display="flex"
          alignItems="left"
          flexDirection="column"
          gap={0.5}
          flex={1}
        >
          <Typography variant="body2" sx={{ wordBreak: 'break-word' }}>
            {t('{{name}}', { name: field.name })}
          </Typography>
          <Box>
            <Typography variant="caption" sx={{ wordBreak: 'break-word' }}>
              {t('{{description}}', { description: field.description })}
            </Typography>
          </Box>
        </Box>

        <Box flex={0.5} display="flex" justifyContent="flex-end">
          <DocumentStatus status={status} />
        </Box>
      </Box>

      <AttachButton
        document={document}
        onAttachDocument={async ({ file }) => await onAttachDocument({ file })}
        onEditDocument={async ({ file }) => await onEditDocument({ file })}
      />
    </Box>
  );
};

export default memo(PortalDocumentCard);
