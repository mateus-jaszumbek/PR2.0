'use client';
import { ChangeEvent, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { useAuth } from '@/contexts/AuthContext';
import { useLoading } from '@/contexts/LoadingContext';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IUser } from '@/types/api/users';
import { validateFile } from '@/utils';
import { ALLOWED_IMAGE_FILE_TYPES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { CameraAltOutlined } from '@mui/icons-material';
import { Avatar, Badge, IconButton } from '@mui/material';

const UserAvatar = () => {
  const { setIsLoading } = useLoading();
  const { user, updateUser } = useAuth();
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChangeImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const [response, error] = await handleErrorAsync(async () => {
      setIsLoading(true);
      const avatarFile = event.target.files?.[0];
      if (!avatarFile) return;

      const validatedAvatarFile = validateFile(avatarFile, {
        allowedTypes: ALLOWED_IMAGE_FILE_TYPES,
      });
      const formData = new FormData();
      formData.append('avatar', validatedAvatarFile);

      const response = await api.patch<IUser>('/auth/users/me/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    }).finally(() => setIsLoading(false));

    if (error) {
      Toast('error', error.message);
      inputRef.current!.value = '';
      return;
    }

    if (!response) return;

    Toast('success', t('Foto de perfil atualizada com sucesso'));
    updateUser(response);
  };

  return (
    <>
      <Badge
        overlap="circular"
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        badgeContent={
          <IconButton onClick={() => inputRef.current?.click()} size="small">
            <Avatar
              sx={{
                backgroundColor: 'background.paper',
                color: 'text.secondary',
                boxShadow: '0px 0px 4px 0px #00000040',
              }}
            >
              <CameraAltOutlined fontSize="small" />
            </Avatar>
          </IconButton>
        }
      >
        <Avatar sx={{ width: 120, height: 120 }} src={user?.avatar || ''} />
      </Badge>

      <input
        data-testid="change-avatar-input"
        className="sr-only"
        type="file"
        ref={inputRef}
        onChange={handleChangeImage}
        accept={Object.values(ALLOWED_IMAGE_FILE_TYPES).join(', ')}
      />
    </>
  );
};

export default UserAvatar;
