'use client';

import { memo } from 'react';
import { useTranslation } from 'react-i18next';

import CustomDataGrid from '@/components/CustomDataGrid';
import { ColumnSettings } from '@/components/CustomDataGrid/util';
import {
  DescriptionTooltip,
  getFieldDocument,
  DocumentStatus,
  getFieldStatus,
  ModuleDocumentRequirement,
} from '@/components/Module/Form/Tabs/Documents';
import AttachButton, {
  FileHandlerParams,
} from '@/components/Module/Form/Tabs/Documents/AttachButton';
import DocumentDateField from '@/components/Module/Form/Tabs/Documents/DocumentDateField';
import { useModulesForm } from '@/contexts/Module/ModuleForm';
import { ICustomerDocument } from '@/types/api/customers';
import { DynamicFieldOption } from '@/types/api/dynamicFieldTabs';
import { IModuleDocument } from '@/types/api/module';
import { InfoOutlined } from '@mui/icons-material';
import { Box } from '@mui/material';

interface IDocumentsGridProps<Documents extends IModuleDocument> {
  fields: DynamicFieldOption[];
  documents: Documents[];
  onChangeDocumentInfo: (
    date: Date | null,
    params: {
      key: 'expires_at' | 'issued_at';
      document: IModuleDocument | ICustomerDocument | null;
    },
  ) => void;
  onEditDocument: (
    params: Omit<FileHandlerParams, 'model' | 'objectId'>,
  ) => Promise<void>;
  onAttachDocument: (
    params: Omit<FileHandlerParams, 'model' | 'objectId'>,
  ) => Promise<void>;
  onRequirementChange: (
    dynamicField: DynamicFieldOption,
    checked: boolean,
  ) => void;
}

const DocumentsGrid = <D extends IModuleDocument>(
  props: IDocumentsGridProps<D>,
) => {
  const {
    fields,
    documents,
    onAttachDocument,
    onEditDocument,
    onChangeDocumentInfo,
    onRequirementChange,
  } = props;
  const { changedDocuments, changedDocumentsErrors, module } = useModulesForm();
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
      description: dynamicField.description,
      is_required: dynamicField,
      issued_at: document?.issued_at || null,
      expires_at: document?.expires_at || null,
      attachments: null,
      status: getFieldStatus(dynamicField, document, module),
    };
  });

  const settings: ColumnSettings<(typeof data)[0]> = {
    name: { label: t('Documentação'), cell: { sx: { width: '60%' } } },
    description: {
      ...centerContent,
      label: t('Descrição'),
      customRender: renderDescription,
    },
    is_required: {
      ...centerContent,
      label: t('Obrigatório'),
      customRender: (field) => (
        <ModuleDocumentRequirement
          dynamicField={field}
          onChange={onRequirementChange}
        />
      ),
    },
    status: {
      ...centerContent,
      label: t('Status'),
      customRender: (status) => <DocumentStatus status={status} />,
    },
    issued_at: {
      ...centerContent,
      label: t('Data emissão'),
      customRender: (value, { id }) => {
        const document = getFieldDocument(id, documents);
        const error =
          document && changedDocumentsErrors[document.id]?.issued_at;

        const updatedValue =
          document && changedDocuments[document.id]?.issued_at
            ? changedDocuments[document.id]?.issued_at
            : null;

        return (
          <DocumentDateField
            onChange={(date) =>
              onChangeDocumentInfo(date, { document, key: 'issued_at' })
            }
            value={updatedValue || (value && new Date(value)) || null}
            disabled={!document}
            helperText={error}
            error={!!error}
          />
        );
      },
    },
    expires_at: {
      ...centerContent,
      label: t('Válido até'),
      customRender: (value, { id }) => {
        const document = getFieldDocument(id, documents);
        const error =
          document && changedDocumentsErrors[document.id]?.expires_at;

        const updatedValue =
          document && changedDocuments[document.id]?.expires_at
            ? changedDocuments[document.id]?.expires_at
            : null;

        return (
          <DocumentDateField
            onChange={(date) =>
              onChangeDocumentInfo(date, { document, key: 'expires_at' })
            }
            value={updatedValue || (value && new Date(value)) || null}
            disabled={!document}
            helperText={error}
            error={!!error}
            hiddenBackground
          />
        );
      },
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

function renderDescription(description: string | null) {
  return (
    <Box display="flex" alignItems="center" justifyContent="center">
      {description && <DescriptionTooltip title={description} />}
      {!description && <InfoOutlined />}
    </Box>
  );
}

export default memo(DocumentsGrid);
