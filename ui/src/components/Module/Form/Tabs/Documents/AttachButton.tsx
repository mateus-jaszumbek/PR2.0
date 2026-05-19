'use client';

import { ChangeEvent, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import NextLink from 'next/link';

import { Toast } from '@/lib/Toast';
import { IModuleDocument } from '@/types/api/module';
import { getFileNameFromURL, validateFile } from '@/utils';
import { ALLOWED_FILE_TYPES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { AddCircleOutline, EditOutlined } from '@mui/icons-material';
import { Box, Button, IconButton, Link, Typography } from '@mui/material';

type FileHandlerParams = {
  file: File;
  fieldId: number;
  objectId: number;
  model: 'analysis' | 'contract' | 'customer';
};

interface IAttachButtonProps {
  document: IModuleDocument | null;
  onEditDocument: (params: Pick<FileHandlerParams, 'file'>) => Promise<void>;
  onAttachDocument: (params: Pick<FileHandlerParams, 'file'>) => Promise<void>;
}

function AttachButton(props: IAttachButtonProps) {
  const { document, onAttachDocument, onEditDocument } = props;
  const inputRef = useRef<HTMLInputElement>(null);
  const { t } = useTranslation();

  const fileName = document?.file ? getFileNameFromURL(document.file) : null;

  const handleInputChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const [validatedFile, error] = await handleErrorAsync(async () => {
      return validateFile(file, { allowedTypes: ALLOWED_FILE_TYPES });
    });

    if (error) {
      Toast('error', error.message);
      return;
    }

    if (!document?.file) {
      await onAttachDocument({ file: validatedFile });
    } else {
      await onEditDocument({ file: validatedFile });
    }
  };

  return (
    <>
      <input
        className="sr-only"
        type="file"
        ref={inputRef}
        onChange={handleInputChange}
        accept={Object.values(ALLOWED_FILE_TYPES).join(', ')}
      />

      {!fileName && (
        <Button
          variant="outlined"
          startIcon={<AddCircleOutline />}
          onClick={() => inputRef.current?.click()}
        >
          {t('Anexar')}
        </Button>
      )}

      {document?.file && (
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Link
            component={NextLink}
            href={document.file}
            target="_blank"
            rel="noopener noreferrer"
            variant="body2"
            sx={{
              overflowX: 'hidden',
              whiteSpace: 'nowrap',
              textOverflow: 'ellipsis',
            }}
          >
            <Typography
              component="span"
              variant="body2"
              noWrap
              sx={{ overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}
            >
              {fileName?.split('.').shift()}
            </Typography>

            <Typography component="span" variant="body2" sx={{ flexShrink: 0 }}>
              .{fileName?.split('.').pop()}
            </Typography>
          </Link>

          <IconButton
            onClick={() => inputRef.current?.click()}
            sx={{ flexShrink: 0, mr: -0.5 }}
            size="small"
            color="primary"
          >
            <EditOutlined sx={{ fontSize: '16px' }} />
          </IconButton>
        </Box>
      )}
    </>
  );
}

export default AttachButton;
export type { FileHandlerParams };
