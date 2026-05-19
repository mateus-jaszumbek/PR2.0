import UserAvatar from '@/components/MyProfile/UserAvatar';
import type { UseAuthReturn } from '@/contexts/AuthContext';
import { render, screen, fireEvent } from '@/utils/testUtils';
import mockApi from '@/utils/testUtils/__mocks__/mockApi';
import { mockUseAuth } from '@/utils/testUtils/__mocks__/mockUseAuth';
import { MOCK_USERS } from '@/utils/testUtils/__mocks__/mockUser';
import { waitFor } from '@testing-library/dom';

const makeSut = (useAuthReturn?: Partial<UseAuthReturn>) => {
  if (useAuthReturn) {
    const mockedUseAuthReturn: UseAuthReturn = {
      user: MOCK_USERS[0],
      updateUser: jest.fn(),
      updateUserCompany: jest.fn(),
      signIn: jest.fn(),
      signOut: jest.fn(),
      isAuthenticated: true,
      ...useAuthReturn,
    };
    mockUseAuth.mockReturnValue(mockedUseAuthReturn);
  }

  render(<UserAvatar />);
};

describe('<UserAvatar />', () => {
  afterEach(() => {
    mockApi().patch.mockClear();
    mockUseAuth.mockClear();
  });

  it('should render user avatar component correctly', () => {
    makeSut({ user: { ...MOCK_USERS[0], avatar: '/avatar/mock' } });

    expect(screen.queryByRole('img')).toHaveAttribute('src', '/avatar/mock');
    expect(screen.queryByTestId('CameraAltOutlinedIcon')).toBeInTheDocument();
    expect(screen.queryByTestId('change-avatar-input')).toBeInTheDocument();
  });

  it('should render person icon fallback when user does not have an avatar', () => {
    makeSut({ user: { ...MOCK_USERS[0], avatar: null } });

    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.queryByTestId('PersonIcon')).toBeInTheDocument();
  });

  it('should render toast error when file is invalid format', async () => {
    const file = new File(['file-bits'], 'mock_file', { type: 'text/plain' });

    makeSut();
    await changeAvatar(file);
    expect(
      await screen.findByText(/formato não suportado!/i),
    ).toBeInTheDocument();
  });

  it('should render toast error when file bigger than allowed', async () => {
    const file = new File(['file-bits'], 'mock_file', { type: 'image/png' });
    Object.defineProperty(file, 'size', { value: 31 * 1024 * 1024 }); // 31 MB;

    makeSut();
    await changeAvatar(file);
    expect(
      await screen.findByText(/tamanho do arquivo excede o limite permitido/i),
    ).toBeInTheDocument();
  });

  it('should render toast error when api throws', async () => {
    mockApi().patch.mockRejectedValueOnce({ message: 'Awful photo' });

    const updateUser = jest.fn();
    const file = new File(['file-bits'], 'mock_file', { type: 'image/png' });
    makeSut({ updateUser });

    await changeAvatar(file);

    expect(updateUser).not.toHaveBeenCalled();
    expect(await screen.findByText(/awful photo/i)).toBeInTheDocument();
  });

  it('should call api correctly when update avatar photo', async () => {
    const mockReturnUser = { name: 'Little Doe', avatar: '/avatar/little-doe' };
    mockApi().patch.mockResolvedValueOnce({ data: mockReturnUser });
    const file = new File(['file-bits'], 'mock_file', { type: 'image/png' });
    const updateUser = jest.fn();

    makeSut({ updateUser });
    await changeAvatar(file);

    const formData = new FormData();
    formData.append('avatar', file);

    expect(mockApi().patch).toHaveBeenCalledTimes(1);
    expect(mockApi().patch).toHaveBeenCalledWith('/auth/users/me/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    expect(updateUser).toHaveBeenCalledTimes(1);
    expect(updateUser).toHaveBeenCalledWith(mockReturnUser);
    expect(
      await screen.findByText(/foto de perfil atualizada com sucesso/i),
    ).toBeInTheDocument();
  });
});

async function changeAvatar(file?: File) {
  await waitFor(() => {
    fireEvent.click(screen.getByRole('button'));
    fireEvent.change(screen.getByTestId('change-avatar-input'), {
      target: { files: [file] },
    });
  });
}
