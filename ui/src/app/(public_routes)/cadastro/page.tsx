import RegistrationForm from '@/components/RegistrationForm';
import { Box } from '@mui/material';

export default function Register() {
  return (
    <Box
      display="flex"
      flexDirection="column"
      gap={2}
      sx={{
        px: { xs: '16px' },
        p: { sm: '24px' },
        backgroundColor: { sm: 'background.paper' },
        minWidth: { sm: '472px' },
        minHeight: { xs: '100%', sm: '414px' },
        borderRadius: { sm: 1.5 },
      }}
    >
      <RegistrationForm />
    </Box>
  );
}
