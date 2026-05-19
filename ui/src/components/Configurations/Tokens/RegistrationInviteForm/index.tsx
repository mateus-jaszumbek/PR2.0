'use client';

import { FieldValues } from 'react-hook-form';

import RegisterTokenAccessLink from '@/components/Configurations/Tokens/RegistrationInviteForm/AccessLink';
import FormButtons from '@/components/Configurations/Tokens/RegistrationInviteForm/Buttons';
import RegistrationInviteFormFields from '@/components/Configurations/Tokens/RegistrationInviteForm/RegistrationInviteFormFields';
import CustomForm from '@/components/ReactHookForm/CustomForm';
import { IRegistrationInvite } from '@/types/api/registrationInvites';
import { dateZeroHour } from '@/utils';
import { registrationInviteSchema } from '@/validators/registrationInvite';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box } from '@mui/material';

interface IRegistrationInviteFormProps {
  onSubmit: (values: FieldValues) => void;
  registrationInvite?: IRegistrationInvite;
}

/**
 * RegistrationInviteForm component.
 *
 * @param {Function} props.onSubmit - The function to call when the form is submitted.
 * @param {Object} props.registrationInvite - The registration invite object. If provided, it is used to edit the registration invite. If not provided, it is used to create a new registration invite.
 */
const RegistrationInviteForm: React.FC<IRegistrationInviteFormProps> = (
  props,
) => {
  const { onSubmit, registrationInvite } = props;

  const isCreatingToken = !!registrationInvite;

  const sevenDaysFromNow = dateZeroHour();
  sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);

  let initialValues = {
    plan: registrationInvite?.plan.id || '',
    billing_interval: registrationInvite?.billing_interval || '',
    total_discount_micros: registrationInvite?.total_discount_micros || 0,
    installments_count: registrationInvite?.installments_count || 1,
    valid_until: registrationInvite?.valid_until
      ? dateZeroHour(new Date(registrationInvite.valid_until))
      : null,
    name: registrationInvite?.name || '',
    email: registrationInvite?.email || '',
    phone: registrationInvite?.phone || '',
    expires_at: registrationInvite?.expires_at
      ? dateZeroHour(new Date(registrationInvite.expires_at))
      : sevenDaysFromNow,
  };

  return (
    <CustomForm
      onSubmit={onSubmit}
      resolver={zodResolver(registrationInviteSchema())}
      defaultValues={initialValues}
      values={initialValues}
      validateOn="onSubmit"
      reValidateMode="onSubmit"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: { xs: '100%', md: '92%' },
      }}
    >
      <Box flex={0.8} display="flex" alignItems="center" sx={[{ mt: 4 }]}>
        <RegistrationInviteFormFields defaultPlan={registrationInvite?.plan} />
      </Box>

      {isCreatingToken && (
        <FormButtons registrationInviteKey={registrationInvite.key} />
      )}

      <Box
        flex={0.2}
        mt={{ xs: 6, md: 2 }}
        mb={{ ...(isCreatingToken && { xs: 12, sm: 10 }), md: 2 }}
        display="flex"
        alignItems="flex-end"
      >
        <RegisterTokenAccessLink
          frontendUrl={registrationInvite?.frontend_url}
        />
      </Box>
    </CustomForm>
  );
};

export default RegistrationInviteForm;
