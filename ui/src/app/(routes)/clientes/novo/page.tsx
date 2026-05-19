'use client';

import { useTranslation } from 'react-i18next';

import BreadCrumbsHeader from '@/components/BreadCrumbersHeader';
import CustomerForm from '@/components/Customers/CustomerForm';
import { ROUTES } from '@/utils/constants';
import { Box } from '@mui/material';

export default function NewCustomerPage() {
  const { t } = useTranslation();

  const headerBreadcrumbs = [
    { label: t('Clientes'), href: ROUTES.customers.index },
    { label: t('Novo cliente') },
  ];

  return (
    <Box>
      <BreadCrumbsHeader
        title={t('Novo cliente')}
        breadcrumbsLinks={headerBreadcrumbs}
      />
      <CustomerForm />
    </Box>
  );
}
