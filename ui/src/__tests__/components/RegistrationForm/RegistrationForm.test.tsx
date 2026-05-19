import RegistrationForm, {
  RegistrationSteps,
} from '@/components/RegistrationForm';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { render, screen, fireEvent, waitFor } from '@/utils/testUtils';

jest.mock('next/navigation', () => {
  const actual = jest.requireActual('next/navigation');
  return {
    ...actual,
    useSearchParams: jest.fn(() => ({ get: jest.fn(() => null) })),
    useRouter: jest.fn(() => ({ push: jest.fn(), replace: jest.fn() })),
  };
});

jest.mock('@/lib/Toast', () => {
  const actual = jest.requireActual('@/lib/Toast');
  return { ...actual, Toast: jest.fn() };
});

jest.mock('@/services/api', () => {
  const actual = jest.requireActual('@/services/api');
  return { ...actual, api: { post: jest.fn() } };
});

const defaultRegisterValues = {
  name: 'John Doe',
  phone: '11999999999',
  email: 'john@example.com',
  cpf: '12345678900',
  password: 'Pass@123',
  re_password: 'Pass@123',
  cnpj: '12345678000199',
  company_full_name: 'Acme LTDA',
  company_display_name: 'Acme',
  no_cnpj: false,
  initial_analysis_number: 1,
  initial_contract_number: 1,
};

jest.mock('@/components/RegistrationForm/useRegistrationKey', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    getRegisterValues: defaultRegisterValues,
    tokenKey: 'invite-token',
    isFetchingToken: false,
  })),
}));

jest.mock('@/components/ReactHookForm/CustomForm', () => ({
  __esModule: true,
  default: ({ onSubmit, children }: any) => (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(defaultRegisterValues);
      }}
    >
      {children}
      <button type="submit">submit</button>
    </form>
  ),
}));

jest.mock('@/components/RegistrationForm/RegisterUserData', () => ({
  __esModule: true,
  default: ({ onClickNext }: any) => (
    <div>
      <span>RegisterUserData</span>
      <button type="button" onClick={onClickNext}>
        next-user
      </button>
    </div>
  ),
}));

jest.mock('@/components/RegistrationForm/RegisterCompanyData', () => ({
  __esModule: true,
  default: () => (
    <div>
      <span>RegisterCompanyData</span>
    </div>
  ),
}));

jest.mock('@/components/RegistrationForm/RegistrationHeader', () => ({
  __esModule: true,
  default: ({ currentStep, onBack }: any) => (
    <div>
      <span>step-{currentStep}</span>
      <button type="button" onClick={onBack}>
        back
      </button>
    </div>
  ),
}));

jest.mock('@/components/RegistrationForm/VerifyEmail', () => ({
  __esModule: true,
  default: ({ onClickAccessAccount, email }: any) => (
    <div>
      <span>VerifyEmail</span>
      <span>email-{email}</span>
      <button type="button" onClick={onClickAccessAccount}>
        go-account
      </button>
    </div>
  ),
}));

jest.mock('@/utils/handlers', () => ({
  __esModule: true,
  handleErrorAsync: async (fn: any) => {
    try {
      await fn();
      return [undefined, null];
    } catch (e: any) {
      return [undefined, e];
    }
  },
}));

function makeSut(options?: {
  registrationKey?: Partial<{
    getRegisterValues: typeof defaultRegisterValues;
    tokenKey: string;
    isFetchingToken: boolean;
  }>;
  searchParamsGet?: (key: string) => string | null;
  router?: Partial<{ push: jest.Mock; replace: jest.Mock }>;
}) {
  const useRegistrationKey =
    require('@/components/RegistrationForm/useRegistrationKey').default;
  useRegistrationKey.mockReturnValue({
    getRegisterValues: defaultRegisterValues,
    tokenKey: 'invite-token',
    isFetchingToken: false,
    ...(options?.registrationKey || {}),
  });

  const { useSearchParams, useRouter } = require('next/navigation');
  if (options?.searchParamsGet) {
    useSearchParams.mockReturnValue({ get: jest.fn(options.searchParamsGet) });
  }
  if (options?.router) {
    useRouter.mockReturnValue({
      push: options.router.push || jest.fn(),
      replace: options.router.replace || jest.fn(),
    });
  }

  render(<RegistrationForm />);

  return {
    useRegistrationKey,
    useSearchParams,
    useRouter,
  };
}

describe('<RegistrationForm />', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders initial USER_DATA step and can navigate to COMPANY_DATA', async () => {
    makeSut();

    expect(
      screen.getByText('step-' + RegistrationSteps.USER_DATA),
    ).toBeInTheDocument();
    expect(screen.getByText('RegisterUserData')).toBeInTheDocument();

    await waitFor(() => fireEvent.click(screen.getByText('next-user')));

    expect(
      screen.getByText('step-' + RegistrationSteps.COMPANY_DATA),
    ).toBeInTheDocument();
    expect(screen.getByText('RegisterCompanyData')).toBeInTheDocument();

    await waitFor(() => fireEvent.click(screen.getByText('back')));
    expect(
      screen.getByText('step-' + RegistrationSteps.USER_DATA),
    ).toBeInTheDocument();
  });

  it('shows loading spinner when token is fetching', () => {
    makeSut({ registrationKey: { isFetchingToken: true } });
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('submits and goes to VERIFY_EMAIL when there is no email key', async () => {
    (api.post as jest.Mock).mockResolvedValue({});
    makeSut({ searchParamsGet: () => null });
    await waitFor(() => fireEvent.click(screen.getByText('submit')));

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith(
        '/auth/users/',
        expect.objectContaining({ registration_invite: 'invite-token' }),
      ),
    );
    expect(
      await screen.findByText('step-' + RegistrationSteps.VERIFY_EMAIL),
    ).toBeInTheDocument();
    expect(
      await screen.findByText('email-john@example.com'),
    ).toBeInTheDocument();
  });

  it('submits and redirects to login when email key is present', async () => {
    const mockReplace = jest.fn();
    makeSut({
      searchParamsGet: () => 'email-key-123',
      router: { replace: mockReplace },
    });
    (api.post as jest.Mock).mockResolvedValue({});
    await waitFor(() => fireEvent.click(screen.getByText('submit')));

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith(
        '/auth/users/?email_key=email-key-123',
        expect.any(Object),
      ),
    );
    await waitFor(() =>
      expect(Toast).toHaveBeenCalledWith('success', expect.any(String)),
    );
    await waitFor(() => expect(mockReplace).toHaveBeenCalled());
  });

  it('shows error toast when submission fails', async () => {
    const error = new Error('Error');
    (api.post as jest.Mock).mockRejectedValue(error);
    makeSut({ searchParamsGet: () => null });
    await waitFor(() => fireEvent.click(screen.getByText('submit')));
    await waitFor(() => expect(Toast).toHaveBeenCalledWith('error', 'Error'));
  });
});
