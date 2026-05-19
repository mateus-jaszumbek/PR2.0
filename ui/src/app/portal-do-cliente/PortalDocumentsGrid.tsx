'use client';

import { memo } from 'react';
import { useTranslation } from 'react-i18next';

import CustomDataGrid from '@/components/CustomDataGrid';
import { ColumnSettings } from '@/components/CustomDataGrid/util';
import {
  getFieldDocument,
  DocumentStatus,
  getFieldStatus,
} from '@/components/Module/Form/Tabs/Documents';
import AttachButton from '@/components/Module/Form/Tabs/Documents/AttachButton';
import { IModule, IModuleDocument } from '@/types/api/module';
import { Box } from '@mui/material';

export type PortalDynamicField = {
  id: number;
  name: string;
  description?: string | null;
  is_required?: boolean;
  module?: string;
};

type ModuleRequirement = {
  unrequired_dynamic_fields?: IModule['unrequired_dynamic_fields'];
  required_dynamic_fields?: IModule['required_dynamic_fields'];
} | null;

interface IPortalDocumentsGridProps<Documents extends IModuleDocument> {
  fields: PortalDynamicField[];
  documents: Documents[];
  moduleRequirement: ModuleRequirement;
  onEditDocument: (params: { file: File; fieldId: number }) => Promise<void>;
  onAttachDocument: (params: { file: File; fieldId: number }) => Promise<void>;
}

const PortalDocumentsGrid = <D extends IModuleDocument>(
  props: IPortalDocumentsGridProps<D>,
) => {
  const {
    fields,
    documents,
    moduleRequirement,
    onAttachDocument,
    onEditDocument,
  } = props;
  const { t } = useTranslation();

  const centerContent = {
    cell: { sx: { textAlign: 'center' } },
    headerCell: { sx: { textAlign: 'center' } },
  };

  const data = fields.map((dynamicField) => {
    const document = getFieldDocument(dynamicField.id, documents);

    return {
      id: dynamicField.id,
      name: dynamicField.name,
      description: dynamicField.description ?? null,
      attachments: null,
      status: getFieldStatus(
        {
          id: dynamicField.id,
          is_required: Boolean(dynamicField.is_required),
        } as any,
        document,
        moduleRequirement as any,
      ),
    };
  });

  const settings: ColumnSettings<(typeof data)[0]> = {
    name: { label: t('Documentação'), cell: { sx: { width: '60%' } } },
    description: {
      ...centerContent,
      label: t('Descrição'),
      customRender: (description: string | null) =>
        renderDescription(description, t),
    },
    status: {
      ...centerContent,
      label: t('Status'),
      customRender: (status) => <DocumentStatus status={status} />,
    },
    attachments: {
      cell: { sx: { textAlign: 'center', width: '150px' } },
      headerCell: { sx: { textAlign: 'center' } },
      label: t('Anexos'),
      customRender: (_, { id }) => {
        const document = getFieldDocument(id, documents);

        return (
          <Box sx={{ maxWidth: '150px' }}>
            <AttachButton
              document={document}
              onAttachDocument={async ({ file }) =>
                await onAttachDocument({ file, fieldId: id })
              }
              onEditDocument={async ({ file }) =>
                await onEditDocument({ file, fieldId: id })
              }
            />
          </Box>
        );
      },
    },
  };

  return <CustomDataGrid data={data} columnsSettings={settings} />;
};

function renderDescription(
  description: string | null,
  t: (key: string, params?: Record<string, unknown>) => string,
) {
  return (
    <Box display="flex" alignItems="center" justifyContent="center">
      {t('{{description}}', { description: description })}
    </Box>
  );
}

export default memo(PortalDocumentsGrid);
