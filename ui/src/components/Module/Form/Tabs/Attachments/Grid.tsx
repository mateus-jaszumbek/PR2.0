'use client';

import { useTranslation } from 'react-i18next';

import CustomDataGrid from '@/components/CustomDataGrid';
import { ColumnSettings } from '@/components/CustomDataGrid/util';
import { FileName } from '@/components/Module/Form/Tabs/Attachments';
import { useAuth } from '@/contexts/AuthContext';
import { IModuleAttachment } from '@/types/api/module';
import { formatShortDate } from '@/utils';
import { Box } from '@mui/material';

interface IAttachmentsGridProps {
  attachments: IModuleAttachment[];
  onRemove: (id: number) => void;
}

const AttachmentsGrid = ({ attachments, onRemove }: IAttachmentsGridProps) => {
  const { t } = useTranslation();
  const { user } = useAuth();

  const formatDate = (date: string) => {
    return formatShortDate(date, user?.language_preference);
  };

  const settings: ColumnSettings<IModuleAttachment> = {
    name: { label: t('Outros anexos'), cell: { sx: { width: '60%' } } },
    created_at: {
      label: t('Data inclusão'),
      cell: { sx: { width: '15%' } },
      customRender: formatDate,
    },
    file: {
      label: t('Anexos'),
      cell: { sx: { width: '25%' } },
      customRender: (value, { id }) => (
        <Box sx={{ maxWidth: '250px' }}>
          <FileName href={value} onRemove={() => onRemove(id)} />
        </Box>
      ),
    },
  };

  return <CustomDataGrid data={attachments} columnsSettings={settings} />;
};

export default AttachmentsGrid;
