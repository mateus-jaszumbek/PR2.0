'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import CustomInputMask from '@/components/CustomInputMask';
import EditCustomerModal from '@/components/Modals/Customers/EditCustomerModal';
import AddProponent from '@/components/Module/Form/Tabs/BaseData/Proponents/Add';
import { useLoading } from '@/contexts/LoadingContext';
import { useModulesForm } from '@/contexts/Module/ModuleForm';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import {
  Customer,
  CustomerWithSimpleField,
  ICustomerDocument,
} from '@/types/api/customers';
import { IModule } from '@/types/api/module';
import { inputCpfMask } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { Add, DeleteOutline, PortraitOutlined } from '@mui/icons-material';
import {
  Box,
  Button,
  IconButton,
  TextField,
  TextFieldProps,
  Typography,
  useMediaQuery,
} from '@mui/material';

const CustomerDynamicFieldNames = {
  Name: 'Nome completo',
  CPF: 'CPF',
} as const;

const Proponents = () => {
  const { t } = useTranslation();
  const { setIsLoading } = useLoading();
  const smUp = useMediaQuery((theme) => theme.breakpoints.up('sm'));

  const { module, updateModule, customersDynamicTabs } = useModulesForm();

  const dynamicFields = customersDynamicTabs?.flatMap((tab) => [
    ...tab.no_groups_dynamic_fields,
    ...tab.groups.flatMap((group) => group.fields),
  ]);

  const [isAddingProponent, setIsAddingProponent] = useState(false);
  const [proponentDetailsId, setProponentDetailsId] = useState<number | null>(
    null,
  );

  const hasProponents = (module?.customers?.length || 0) > 0;
  const customerToEdit =
    module?.customers?.find(({ id }) => id === proponentDetailsId) || null;

  const handleAddProponent = async (proponent: Customer) => {
    let customerDocuments: ICustomerDocument[] | null = null;
    if (module?.id) {
      setIsLoading(true);
      const [response, error] = await handleErrorAsync(async () => {
        const endpoint = `/api/customers/${proponent.id}/`;
        const { data } = await api.get<Customer>(endpoint);
        return data;
      }).finally(() => setIsLoading(false));

      if (error) {
        Toast('error', error.message);
        return;
      }
      customerDocuments = response.documents;
    }

    const newCustomer = {
      id: proponent.id,
      cpf: getProponentDisplayInfo(proponent, CustomerDynamicFieldNames.CPF),
      name: getProponentDisplayInfo(proponent, CustomerDynamicFieldNames.Name),
      documents: customerDocuments ?? proponent.documents,
    };

    updateModule((prev) => {
      if (!prev) return { customers: [newCustomer] } as IModule;
      return { ...prev, customers: [...(prev.customers ?? []), newCustomer] };
    });

    setIsAddingProponent(false);
  };

  const handleRemoveProponent = (proponentId: number) => {
    updateModule((prev) => {
      if (!prev) return prev;
      const newCustomers = prev.customers?.filter((c) => c.id !== proponentId);
      return { ...prev, customers: newCustomers };
    });
  };

  const handleEditProponent = (proponentUpdated: CustomerWithSimpleField) => {
    const fullnameDynamicField = dynamicFields?.find(
      ({ name }) => name === CustomerDynamicFieldNames.Name,
    );
    const cpfDynamicField = dynamicFields?.find(
      ({ name }) => name === CustomerDynamicFieldNames.CPF,
    );
    const getValue = (fieldId?: number) =>
      proponentUpdated.dynamic_values.find(({ field }) => field === fieldId)
        ?.value || '';

    updateModule((prev) => {
      if (!prev) return prev;

      const customersUpdated = prev.customers?.map((customer) => {
        if (customer.id !== proponentUpdated.id) return customer;

        return {
          id: proponentUpdated.id,
          documents: proponentUpdated.documents,
          cpf: getValue(cpfDynamicField?.id),
          name: getValue(fullnameDynamicField?.id),
        };
      });

      return { ...prev, customers: customersUpdated };
    });

    setProponentDetailsId(null);
  };

  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 2, md: 0 } }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {hasProponents &&
          module?.customers?.map(({ id, name, cpf }, i) => (
            <Box
              key={id}
              width="100%"
              sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
            >
              <ProponentHeader
                count={i + 1}
                onRemoveProponent={() => handleRemoveProponent(id)}
                onViewProponentDetails={() => setProponentDetailsId(id)}
              />

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '100%', md: '30% 70%' },
                  maxWidth: { xs: '100%', md: 'calc(100% - 20px)' },
                  gap: 2,
                }}
              >
                <CustomInputMask
                  mask={inputCpfMask}
                  label={t('CPF')}
                  value={cpf}
                  variant="standard"
                  disabled
                />

                <StandardInput
                  label={t('Nome completo')}
                  value={name}
                  disabled
                />
              </Box>
            </Box>
          ))}

        {(!hasProponents || isAddingProponent) && (
          <AddProponent
            proponents={module?.customers || []}
            onAddProponent={handleAddProponent}
            onCancel={() => setIsAddingProponent(false)}
            dynamicFields={dynamicFields ?? null}
            autoFocus={isAddingProponent}
          />
        )}
      </Box>

      {hasProponents && !isAddingProponent && (
        <Box display="flex" justifyContent={{ xs: 'center', sm: 'end' }}>
          <Button
            variant={smUp ? 'text' : 'outlined'}
            startIcon={<Add />}
            onClick={() => setIsAddingProponent(true)}
            fullWidth={!smUp}
          >
            {t('Proponente')}
          </Button>
        </Box>
      )}

      {proponentDetailsId && (
        <EditCustomerModal
          open={!!proponentDetailsId}
          onClose={() => setProponentDetailsId(null)}
          onEditSuccess={handleEditProponent}
          customerId={proponentDetailsId}
          customerName={customerToEdit?.name || ''}
        />
      )}
    </Box>
  );
};

interface IProponentHeaderProps {
  count: number;
  onRemoveProponent: () => void;
  onViewProponentDetails: () => void;
}

function ProponentHeader(props: IProponentHeaderProps) {
  const { count, onRemoveProponent, onViewProponentDetails } = props;
  const { t } = useTranslation();

  return (
    <Box display="flex" alignItems="center" justifyContent="space-between">
      <Box
        display="flex"
        alignItems="center"
        gap={{ xs: 0, sm: 4 }}
        sx={{
          justifyContent: { xs: 'space-between', sm: 'flex-start' },
          width: { xs: '100%', sm: 'auto' },
        }}
      >
        <ProponentCount count={count} />

        <Button
          onClick={onViewProponentDetails}
          startIcon={<PortraitOutlined color="primary" />}
          sx={{ color: 'text.secondary' }}
        >
          {t('Dados do cliente')}
        </Button>
      </Box>

      <IconButton onClick={onRemoveProponent}>
        <DeleteOutline />
      </IconButton>
    </Box>
  );
}

export function ProponentCount({ count }: { count: number }) {
  const { t } = useTranslation();
  return (
    <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>
      {t('{{count}}º Proponente', { count, ordinal: true })}
    </Typography>
  );
}

export function StandardInput(props: TextFieldProps<'standard'>) {
  return <TextField {...props} variant="standard" />;
}

export function getProponentDisplayInfo(
  proponent: Customer,
  dynamicFieldName: string,
) {
  const dynamicValue = proponent.dynamic_values.find(
    ({ field: { name } }) => name === dynamicFieldName,
  );

  return dynamicValue ? dynamicValue.value : '';
}

export default Proponents;
