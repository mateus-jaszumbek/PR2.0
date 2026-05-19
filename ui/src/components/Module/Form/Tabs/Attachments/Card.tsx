'use client';

import { FileName } from '@/components/Module/Form/Tabs/Attachments';
import { useAuth } from '@/contexts/AuthContext';
import { formatShortDate } from '@/utils';
import { Box, Typography } from '@mui/material';

interface IAttachmentCardProps {
  name: string;
  createdAt: string;
  file: string;
  onRemove?: () => void;
}

const AttachmentCard = (props: IAttachmentCardProps) => {
  const { createdAt, name, file, onRemove } = props;

  const { user } = useAuth();

  return (
    <Box
      display="flex"
      flexDirection="column"
      gap={2}
      sx={{ border: '1px solid #00000033', borderRadius: '12px', p: 2 }}
    >
      <Box display="flex" justifyContent="space-between">
        <Typography variant="body2">{name}</Typography>

        <Typography variant="body2" color="text.secondary">
          {formatShortDate(createdAt, user?.language_preference)}
        </Typography>
      </Box>

      <FileName href={file} onRemove={onRemove} />
    </Box>
  );
};

export default AttachmentCard;
