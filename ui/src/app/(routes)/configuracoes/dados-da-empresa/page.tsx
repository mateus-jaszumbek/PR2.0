'use client';

import { FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import BreadCrumbsHeader from '@/components/BreadCrumbersHeader';
import CompanyDataFormFields, {
  CompanyEntityType,
} from '@/components/Configurations/CompanyData/FormFields';
import CustomForm from '@/components/ReactHookForm/CustomForm';
import { useAuth } from '@/contexts/AuthContext';
import useFirstDataFetch from '@/hooks/useFirstDataFetch';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { ICompany } from '@/types/api/companies';
import { handleErrorAsync } from '@/utils/handlers';
import { hasPermission } from '@/utils/permissions';
import { getUpdateCompanySchema } from '@/validators/companies';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Button, Skeleton, Typography } from '@mui/material';
import Grid from '@mui/material/Grid2';

const CompanyData = () => {
  const { user, updateUserCompany } = useAuth();
  const { t } = useTranslation();

  const canViewCompanyData = !!user && hasPermission(user, 'view_company');
  const canEditCompanyData = !!user && hasPermission(user, 'change_company');

  const [company, isLoading] = useFirstDataFetch<ICompany>({
    url: `/api/companies/${user?.membership.company.id}/`,
    preventFetch: !canViewCompanyData,
  });

  const handleSubmit = async (values: FieldValues) => {
    if (!canEditCompanyData) return;

    const body = {
      ...values,
      ...(values.entity_type === CompanyEntityType.Individual
        ? { cnpj: null, cpf: values.cpf }
        : { cpf: null, cnpj: values.cnpj }),
    };

    const [updatedCompany, error] = await handleErrorAsync(async () => {
      const { data } = await api.patch<ICompany>(
        `/api/companies/${company?.id}/`,
        body,
      );
      return data;
    });

    if (error) {
      Toast('error', error.message);
      return;
    }

    updateUserCompany(updatedCompany);
    Toast('success', t('Dados da empresa atualizados com sucesso!'));
  };

  const values = {
    ...company,
    email: company?.email || '',
    phone: company?.phone || '',
    alternative_phone: company?.alternative_phone || '',
    website_url: company?.website_url || '',
    zipcode: company?.zipcode || '',
    state: company?.state || '',
    city: company?.city || '',
    street: company?.street || '',
    number: company?.number || '',
    neighbourhood: company?.neighbourhood || '',
    complement: company?.complement || '',
    country: company?.country || '',
    entity_type: company?.cnpj
      ? CompanyEntityType.LegalEntity
      : CompanyEntityType.Individual,
  };

  return (
    <Box sx={{ width: '100%', display: 'block', height: '100%' }}>
      <BreadCrumbsHeader
        title={
          isLoading || !canViewCompanyData ? t('Dados da empresa') : undefined
        }
        breadcrumbsLinks={[
          { label: t('Configurações'), href: '/configuracoes' },
          { label: t('Dados da empresa') },
        ]}
      />

      {!canViewCompanyData && (
        <Typography color="text.secondary" sx={{ mt: 5, textAlign: 'center' }}>
          {t('Você não tem permissão ver os dados da empresa.')}
        </Typography>
      )}

      {canViewCompanyData && (
        <>
          {isLoading && <CustomSkeleton />}
          {!isLoading && (
            <CustomForm
              disabled={!canEditCompanyData}
              validateOn="onSubmit"
              onSubmit={handleSubmit}
              defaultValues={values}
              values={values}
              resolver={zodResolver(getUpdateCompanySchema())}
              minHeight="100%"
              display="flex"
              flexDirection="column"
              justifyContent="space-between"
              pb={{ xs: 18, sm: 12, md: 0 }}
            >
              {({ formState: { disabled, isSubmitting }, reset }) => (
                <>
                  <CompanyDataFormFields />

                  {!disabled && (
                    <Box
                      alignSelf="end"
                      justifySelf="end"
                      display="flex"
                      flexDirection={{ xs: 'column', sm: 'row' }}
                      gap={2}
                      width={{ xs: '100%', md: '354px' }}
                      sx={(theme) => ({
                        my: 4,
                        [theme.breakpoints.down('md')]: {
                          backgroundColor: theme.palette.background.paper,
                          boxShadow: '0px 0px 4px 0px #00000040',
                          p: 2,
                          my: 0,
                          position: 'fixed',
                          right: 0,
                          bottom: 0,
                        },
                      })}
                    >
                      <Button
                        variant="outlined"
                        onClick={() =>
                          reset(values, { keepDefaultValues: true })
                        }
                        sx={{ textTransform: 'none' }}
                        fullWidth
                      >
                        {t('Cancelar')}
                      </Button>
                      <Button
                        type="submit"
                        loading={isSubmitting}
                        variant="contained"
                        sx={{ textTransform: 'none' }}
                        fullWidth
                      >
                        {t('Salvar edição')}
                      </Button>
                    </Box>
                  )}
                </>
              )}
            </CustomForm>
          )}
        </>
      )}
    </Box>
  );
};

function CustomSkeleton() {
  return (
    <Grid container columns={12} spacing={2.5} sx={{ mt: { xs: 8, md: 2 } }}>
      <Grid size={12}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column-reverse', md: 'row' },
            gap: { xs: 1.5, md: 3 },
          }}
        >
          <Box flex={1} alignSelf="center" width="100%">
            <Skeleton variant="rectangular" height={50} />
          </Box>

          <Box flex={1} alignSelf="center">
            <Skeleton variant="rectangular" height={70} width={172} />
          </Box>
        </Box>
      </Grid>

      {Array.from({ length: 2 }).map((_, index) => (
        <Grid key={index} size={{ xs: 12, md: 6 }}>
          <Skeleton variant="rectangular" height={50} />
        </Grid>
      ))}

      <Grid size={12}>
        <Skeleton variant="text" width={120} />
      </Grid>

      {Array.from({ length: 4 }).map((_, index) => (
        <Grid key={index} size={{ xs: 12, md: 6 }}>
          <Skeleton variant="rectangular" height={50} />
        </Grid>
      ))}

      <Grid size={12}>
        <Skeleton variant="text" width={120} />
      </Grid>

      {Array.from({ length: 4 }).map((_, index) => (
        <Grid key={index} size={{ xs: 12, md: 6 }}>
          <Skeleton variant="rectangular" height={50} />
        </Grid>
      ))}
    </Grid>
  );
}

export default CompanyData;
