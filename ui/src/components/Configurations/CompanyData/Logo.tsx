'use client';

import { ChangeEvent, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { useAuth } from '@/contexts/AuthContext';
import { useLoading } from '@/contexts/LoadingContext';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { ICompany } from '@/types/api/companies';
import { validateFile } from '@/utils';
import { ALLOWED_IMAGE_FILE_TYPES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { CameraAltOutlined } from '@mui/icons-material';
import { Avatar, Badge, IconButton, Typography } from '@mui/material';

interface ICompanyLogoProps {
  canEdit: boolean;
}

const CompanyLogo = ({ canEdit }: ICompanyLogoProps) => {
  const { t } = useTranslation();
  const { setIsLoading } = useLoading();
  const { user, updateUserCompany } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);

  const company = user?.membership.company;

  const handleChangeImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const [response, error] = await handleErrorAsync(async () => {
      setIsLoading(true);
      const file = event.target.files?.[0];
      if (!file) return;

      const validatedFile = validateFile(file, {
        allowedTypes: ALLOWED_IMAGE_FILE_TYPES,
      });
      const formData = new FormData();
      formData.append('logo', validatedFile);

      const endpoint = `/api/companies/${company?.id}/`;
      const response = await api.patch<ICompany>(endpoint, formData, {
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

    updateUserCompany(response);
    Toast('success', t('Logo da empresa alterada com sucesso!'));
  };

  const companyLogoSrc = company?.logo;

  return (
    <>
      <Badge
        overlap="circular"
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        sx={{ '& .MuiBadge-badge': { right: '8px' } }}
        badgeContent={
          canEdit && (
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
          )
        }
      >
        <Avatar
          variant="square"
          sx={{ width: 172, height: 80, backgroundColor: '#f1f1f1' }}
          src={companyLogoSrc || ''}
        >
          <Typography
            variant="body2"
            sx={{ color: '#00000033', textTransform: 'uppercase' }}
          >
            {t('Logo empresa')}
          </Typography>
        </Avatar>
      </Badge>

      {canEdit && (
        <input
          data-testid="change-avatar-input"
          className="sr-only"
          type="file"
          ref={inputRef}
          onChange={handleChangeImage}
          accept={Object.values(ALLOWED_IMAGE_FILE_TYPES).join(', ')}
        />
      )}
    </>
  );
};

export default CompanyLogo;
