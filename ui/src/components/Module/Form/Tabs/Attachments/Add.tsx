'use client';

import { ChangeEvent, FormEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLoading } from '@/contexts/LoadingContext';
import { useModulesForm } from '@/contexts/Module/ModuleForm';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IModuleAttachment } from '@/types/api/module';
import { validateFile } from '@/utils';
import { ALLOWED_FILE_TYPES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { AttachFile, Close } from '@mui/icons-material';
import {
  Box,
  Button,
  Fade,
  IconButton,
  Modal,
  TextField,
  Typography,
} from '@mui/material';

interface IAddAttachmentModalProps {
  open: boolean;
  onClose: () => void;
}

type AttachmentState = {
  name: string;
  file: File | null;
  error: string | null;
};

const AddAttachmentModal = (props: IAddAttachmentModalProps) => {
  const { onClose, open } = props;

  const initialState = { name: '', file: null, error: null };

  const { t } = useTranslation();
  const { module, moduleType, setAttachments } = useModulesForm();
  const { setIsLoading } = useLoading();

  const inputRef = useRef<HTMLInputElement>(null);
  const [currentAttachment, setCurrentAttachment] =
    useState<AttachmentState>(initialState);

  const updateAttachment = (updatedAttachment: Partial<AttachmentState>) => {
    setCurrentAttachment((prev) => ({ ...prev, ...updatedAttachment }));
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (file) updateAttachment({ file });
  };

  const close = () => {
    updateAttachment(initialState);
    onClose();
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!currentAttachment.file) {
      Toast('error', t('Selecione um arquivo para anexar'));
      return;
    }

    if (!currentAttachment.name) {
      updateAttachment({ error: t('O nome é obrigatório') });
      return;
    }

    setIsLoading(true);

    const moduleMap = {
      analysis: 'analysis',
      contracts: 'contract',
      customer: 'customer',
    };

    const [response, error] = await handleErrorAsync(async () => {
      const validatedFile = validateFile(currentAttachment.file!, {
        allowedTypes: ALLOWED_FILE_TYPES,
      });

      const formData = new FormData();
      formData.append('file', validatedFile);
      formData.append('name', currentAttachment.name);
      formData.append(moduleMap[moduleType], String(module?.id || ''));

      const { data } = await api.post<IModuleAttachment>(
        `/api/${moduleType}_attachments/`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      );
      return data;
    }).finally(() => setIsLoading(false));

    if (error) {
      Toast('error', error.message);
      return;
    }

    setAttachments((prev) => {
      if (!prev) return [response];
      return [...prev, response];
    });
    Toast('success', t('Anexo adicionado com sucesso'));
    close();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
    >
      <Fade in={open}>
        <Box
          sx={{
            p: 3,
            borderRadius: '28px',
            position: 'relative',
            backgroundColor: 'background.paper',
            width: 'min(434px, 100%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 2,
          }}
        >
          <IconButton
            onClick={close}
            sx={{ position: 'absolute', top: '20px', right: '20px' }}
          >
            <Close sx={{ color: 'text.primary' }} />
          </IconButton>

          <Typography variant="h6" sx={{ alignSelf: 'flex-start' }}>
            {t('Novo anexo')}
          </Typography>

          <Box
            component="form"
            onSubmit={handleSave}
            sx={{
              width: 'min(304px, 100%)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 2.5,
            }}
          >
            <TextField
              variant="standard"
              label={t('Nome')}
              value={currentAttachment.name}
              onChange={(e) => {
                updateAttachment({ name: e.target.value, error: null });
              }}
              error={!!currentAttachment.error}
              helperText={currentAttachment.error}
              fullWidth
            />

            <Button
              fullWidth
              variant="outlined"
              startIcon={!currentAttachment.file ? <AttachFile /> : undefined}
              sx={[
                {
                  p: 2,
                  borderRadius: '12px',
                  borderColor: '#00000033',
                  color: 'text.secondary',
                },
                currentAttachment.file && {
                  display: 'block',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  color: 'primary.main',
                  textDecoration: 'underline !important',
                },
              ]}
              onClick={() => inputRef.current?.click()}
            >
              {!currentAttachment.file && t('Adicionar anexo')}
              {currentAttachment.file && currentAttachment.file.name}
            </Button>

            <Button type="submit" variant="contained" sx={{ px: 6, my: 1 }}>
              {t('Salvar')}
            </Button>

            <input
              className="sr-only"
              type="file"
              ref={inputRef}
              onChange={handleInputChange}
              accept={Object.values(ALLOWED_FILE_TYPES).join(', ')}
            />
          </Box>
        </Box>
      </Fade>
    </Modal>
  );
};

export default AddAttachmentModal;
