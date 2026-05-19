import EditUserForm from '@/components/MyProfile/EditUserForm';
import * as Auth from '@/contexts/AuthContext';
import { IUser } from '@/types/api/users';
import { fireEvent, Matcher, render, screen, waitFor } from '@/utils/testUtils';
import mockApi from '@/utils/testUtils/__mocks__/mockApi';
import { mockUseAuth } from '@/utils/testUtils/__mocks__/mockUseAuth';
import { MOCK_USERS } from '@/utils/testUtils/__mocks__/mockUser';

const makeSut = (mockUseAuth?: Partial<Auth.UseAuthReturn>) => {
  const userMock = { ...MOCK_USERS[0], ...mockUseAuth?.user };
  setupUseAuthMock({ ...mockUseAuth, user: userMock });

  render(<EditUserForm />);
};

describe('<EditUserForm />', () => {
  afterEach(() => jest.clearAllMocks());
  it('should render the EditUserForm component correctly', () => {
    makeSut();

    expect(getInputByLabel(/nome completo/i)).toBeInTheDocument();
    expect(getInputByLabel(/celular/i)).toBeInTheDocument();
    expect(getInputByLabel(/e-mail/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /salvar/i })).toBeInTheDocument();
  });

  it('should render initial values correctly', () => {
    makeSut({
      user: {
        name: 'John Doe',
        phone: '+5511912456678',
        email: 'fake@mail.com',
      } as IUser,
    });

    expect(getInputByLabel(/nome completo/i)).toHaveValue('John Doe');
    expect(getInputByLabel(/celular/i)).toHaveValue('(11) 91245-6678');
    expect(getInputByLabel(/e-mail/i)).toHaveValue('fake@mail.com');
  });

  it('should render toast error when api returns error', async () => {
    mockApi().patch.mockRejectedValueOnce({ message: 'Has occurred an error' });
    makeSut();

    const saveButton = screen.getByRole('button', { name: /salvar/i });
    fireEvent.click(saveButton);
    expect(
      await screen.findByText(/has occurred an error/i),
    ).toBeInTheDocument();
  });

  it('should call api correctly when form is submitted', async () => {
    mockApi().patch.mockResolvedValueOnce({ data: { is_seller: true } });
    const mockUpdateUser = jest.fn();
    makeSut({ updateUser: mockUpdateUser });

    fireEvent.change(getInputByLabel(/nome completo/i), {
      target: { value: 'Mocked User' },
    });
    fireEvent.change(getInputByLabel(/e-mail/i), {
      target: { value: 'fakeuser@email.com' },
    });
    fireEvent.change(getInputByLabel(/celular/i), {
      target: { value: '11999999999' },
    });

    const saveButton = screen.getByRole('button', { name: /salvar/i });
    await waitFor(() => fireEvent.click(saveButton));

    expect(mockApi().patch).toHaveBeenCalledTimes(1);
    expect(mockApi().patch).toHaveBeenCalledWith('/auth/users/me/', {
      name: 'Mocked User',
      phone: '+5511999999999',
    });
    expect(mockApi().post).toHaveBeenCalledTimes(1);
    expect(mockApi().post).toHaveBeenCalledWith('/auth/users/set_email/', {
      new_email: 'fakeuser@email.com',
    });
    expect(mockUpdateUser).toHaveBeenCalledTimes(1);
    expect(mockUpdateUser).toHaveBeenCalledWith({
      is_seller: true,
      email: 'fakeuser@email.com',
      verified_email: false,
      verified_email_at: null,
    });

    expect(
      await screen.findByText(/dados atualizados com sucesso/i),
    ).toBeInTheDocument();
  });

  it('should call updateUser correctly when form is submitted without new email', async () => {
    mockApi().patch.mockResolvedValueOnce({ data: { is_seller: true } });
    const mockUpdateUser = jest.fn();
    makeSut({ updateUser: mockUpdateUser });

    const saveButton = screen.getByRole('button', { name: /salvar/i });
    await waitFor(() => fireEvent.click(saveButton));

    expect(mockUpdateUser).toHaveBeenCalledTimes(1);
    expect(mockUpdateUser).toHaveBeenCalledWith({ is_seller: true });
  });
});

function getInputByLabel(label: Matcher) {
  return screen.getByLabelText<HTMLInputElement>(label);
}

function setupUseAuthMock(mock: Partial<Auth.UseAuthReturn>) {
  mockUseAuth.mockReturnValue({ ...(mock as Auth.UseAuthReturn) });
}
