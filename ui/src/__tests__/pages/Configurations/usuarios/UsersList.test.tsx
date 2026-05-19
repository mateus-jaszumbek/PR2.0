import '@testing-library/jest-dom';
import React from 'react';

import UsersList from '@/app/(routes)/configuracoes/usuarios/page';
import * as Auth from '@/contexts/AuthContext';
import { render, screen, waitFor, act } from '@/utils/testUtils';
import mockApi from '@/utils/testUtils/__mocks__/mockApi';
import { MOCK_COMPANY_INVITES } from '@/utils/testUtils/__mocks__/mockCompanyInvites';
import { mockUseAuth } from '@/utils/testUtils/__mocks__/mockUseAuth';
import { MOCK_USERS } from '@/utils/testUtils/__mocks__/mockUser';

const makeSut = (mockUseAuth?: Partial<Auth.UseAuthReturn>) => {
  const userMock = { ...MOCK_USERS[0], ...mockUseAuth?.user };
  setupUseAuthMock({ ...mockUseAuth, user: userMock });

  const sut = render(<UsersList />);

  return { sut };
};

describe('UsersList', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockApi().get.mockImplementation((url) => {
      if (url === '/auth/users/') {
        return Promise.resolve({ data: MOCK_USERS });
      }
      if (url === '/api/company_invites/') {
        return Promise.resolve({ data: MOCK_COMPANY_INVITES });
      }
      return Promise.reject(new Error('not found'));
    });
  });

  it('renders UsersList page', async () => {
    await act(async () => {
      makeSut();
    });

    expect(screen.getByText('Convidar usuário')).toBeInTheDocument();
    expect(screen.getByText('Convites')).toBeInTheDocument();
    expect(screen.getByText('Lista de Usuários')).toBeInTheDocument();
  });

  it('render correctly href in the link when Convidar usuário', async () => {
    await act(async () => {
      makeSut();
    });

    const inviteUserLink = screen.getByText('Convidar usuário');
    expect(inviteUserLink).toBeInTheDocument();
    expect(inviteUserLink).toHaveAttribute(
      'href',
      '/configuracoes/usuarios/convidar',
    );
  });

  it('displays the correct list of users coming from the api', async () => {
    await act(async () => {
      makeSut();
    });

    await waitFor(() => {
      expect(screen.getAllByText('User Two').length).toBe(1);
      expect(screen.getAllByText('User Three').length).toBe(1);
    });
  });

  it('renders correctly when there are no invites', async () => {
    mockApi().get.mockImplementation((url) => {
      if (url === '/auth/users/') {
        return Promise.resolve({ data: MOCK_USERS });
      }
      if (url === '/api/company_invites/') {
        return Promise.resolve({ data: [] });
      }
      return Promise.reject(new Error('not found'));
    });

    await act(async () => {
      makeSut();
    });

    expect(screen.getByText('Convidar usuário')).toBeInTheDocument();
    expect(
      screen.queryByText(
        'Você não tem autorização para visualizar a lista de convites',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('Lista de Usuários')).toBeInTheDocument();
  });

  it('deletes a user successfully', async () => {
    await act(async () => {
      makeSut({ user: { ...MOCK_USERS[0], is_staff: true } });
    });

    const userId = MOCK_USERS[1].id;
    const deleteUserButton = screen.getByTestId(`delete-button-${userId}`);
    expect(deleteUserButton).toBeInTheDocument();

    await act(async () => {
      deleteUserButton.click();
    });

    expect(
      screen.getByText('Você realmente deseja excluir o usuário?'),
    ).toBeInTheDocument();

    const confirmDeleteButton = screen.getByText('Sim, quero excluir');
    await act(async () => {
      confirmDeleteButton.click();
    });

    await waitFor(() => {
      expect(
        screen.queryByText('Usuário excluído com sucesso!'),
      ).toBeInTheDocument();
    });
  });

  it('deletes an invite successfully', async () => {
    mockApi().delete.mockResolvedValueOnce({});

    await act(async () => {
      makeSut({ user: { ...MOCK_USERS[0], is_staff: true } });
    });

    const inviteKey = MOCK_COMPANY_INVITES[0].key;
    const deleteInviteButton = screen.getByTestId(
      `delete-invite-button-${inviteKey}`,
    );
    expect(deleteInviteButton).toBeInTheDocument();

    await act(async () => {
      deleteInviteButton.click();
    });

    expect(
      screen.getByText(
        'Você realmente deseja excluir o convite a este usuário?',
      ),
    ).toBeInTheDocument();

    const confirmDeleteButton = screen.getByText('Sim, quero excluir');
    await act(async () => {
      confirmDeleteButton.click();
    });

    await waitFor(() => {
      expect(
        screen.queryByText('Convite excluído com sucesso!'),
      ).toBeInTheDocument();
    });
  });

  it('displays no users message when there are no users', async () => {
    mockApi().get.mockImplementation((url) => {
      if (url === '/auth/users/') {
        return Promise.resolve({ data: [] });
      }
      if (url === '/api/company_invites/') {
        return Promise.resolve({ data: MOCK_COMPANY_INVITES });
      }
      return Promise.reject(new Error('not found'));
    });

    await act(async () => {
      makeSut({ user: { ...MOCK_USERS[0], is_staff: true } });
    });

    expect(
      screen.getByText('Ainda não existem usuários cadastrados'),
    ).toBeInTheDocument();
  });
});

function setupUseAuthMock(mock: Partial<Auth.UseAuthReturn>) {
  mockUseAuth.mockReturnValue({ ...(mock as Auth.UseAuthReturn) });
}
