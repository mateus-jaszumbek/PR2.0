'use client';

import { useTranslation } from 'react-i18next';

import { useSearchParams } from 'next/navigation';

import BreadCrumbsHeader from '@/components/BreadCrumbersHeader';
import CustomerForm from '@/components/Customers/CustomerForm';
import withRequiredSearchParamsPage from '@/components/HOC/withRequiredSearchParamsPage';
import { ROUTES } from '@/utils/constants';
import { Box } from '@mui/material';

const EditCustomerPage = () => {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const customerId = searchParams.get('id');

  const breadcrumbsLinks = [
    { label: t('Clientes'), href: ROUTES.customers.index },
    { label: t('Editar cliente') },
  ];

  return (
    <Box width="100%" height="100%" display="flex" flexDirection="column">
      <BreadCrumbsHeader
        title={t('Editar cliente')}
        breadcrumbsLinks={breadcrumbsLinks}
      />

      <CustomerForm customerId={customerId} />
    </Box>
  );
};

export default withRequiredSearchParamsPage(EditCustomerPage, {
  params: ['id'],
  redirectPath: ROUTES.customers.index,
});
