import { SideMenu } from '@/components/SideMenu';
import { UseAuthReturn } from '@/contexts/AuthContext';
import { Toast } from '@/lib/Toast';
import { ROUTES } from '@/utils/constants';
import { fireEvent, render, screen } from '@/utils/testUtils';
import { mockUseAuth } from '@/utils/testUtils/__mocks__/mockUseAuth';
import { mockUseDrawerContext } from '@/utils/testUtils/__mocks__/mockUseDrawerContext';
import { MOCK_USERS } from '@/utils/testUtils/__mocks__/mockUser';

jest.mock('next/navigation', () => ({
  usePathname: jest.fn(() => ROUTES.home),
}));

jest.mock('@/lib/Toast', () => {
  const actual = jest.requireActual('@/lib/Toast');
  return {
    ...actual,
    Toast: jest.fn(),
  };
});

type Subscription = {
  id: number;
  is_active: boolean;
  is_analyze_module_available?: boolean;
  is_contract_module_available?: boolean;
};

function withSubscriptions(
  userIndex: number,
  subs: Subscription[],
): UseAuthReturn {
  const user = { ...MOCK_USERS[userIndex] };
  user.membership = {
    ...user.membership,
    company: { ...user.membership.company, subscriptions: subs },
  } as any;
  return { user } as UseAuthReturn;
}

const makeSut = (children: React.ReactNode = <div />) => {
  return render(<SideMenu>{children}</SideMenu>);
};

describe('<SideMenu />', () => {
  const toggleDrawerOpen = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseDrawerContext.mockReturnValue({
      isDrawerOpen: true,
      toggleDrawerOpen,
    });
    mockUseAuth.mockReturnValue(withSubscriptions(0, []));
  });

  it('renders basic menu items', () => {
    makeSut(<div>content</div>);

    expect(screen.getByText(/Início/i)).toBeInTheDocument();
    expect(screen.getByText(/Clientes/i)).toBeInTheDocument();
    expect(screen.getByText(/Análises/i)).toBeInTheDocument();
    expect(screen.getByText(/Contratos/i)).toBeInTheDocument();
    expect(screen.getByText(/Configurações/i)).toBeInTheDocument();
    expect(screen.getByText(/Ajuda/i)).toBeInTheDocument();
  });

  it('marks HOME as selected when pathname is HOME', () => {
    const { usePathname } = require('next/navigation');
    usePathname.mockReturnValue(ROUTES.home);

    makeSut();

    const homeButton = screen.getByText(/Início/i).closest('a');
    expect(homeButton).toHaveAttribute('href', ROUTES.home);
  });

  it('marks CUSTOMERS as selected when pathname is CUSTOMERS', () => {
    const { usePathname } = require('next/navigation');
    usePathname.mockReturnValue(ROUTES.customers.index);

    makeSut();

    const customersButton = screen.getByText(/Clientes/i).closest('a');
    expect(customersButton).toHaveAttribute('href', ROUTES.customers.index);
  });

  it('marks ANALYSIS as selected when pathname is ANALYSIS', () => {
    const { usePathname } = require('next/navigation');
    usePathname.mockReturnValue(ROUTES.analysis.index);

    mockUseAuth.mockReturnValue(
      withSubscriptions(0, [
        { id: 1, is_active: true, is_analyze_module_available: true },
      ]),
    );

    makeSut();

    const analysisButton = screen.getByText(/Análises/i).closest('a');
    expect(analysisButton).toHaveAttribute('href', ROUTES.analysis.index);
  });

  it('marks CONTRACTS as selected when pathname is CONTRACTS', () => {
    const { usePathname } = require('next/navigation');
    usePathname.mockReturnValue(ROUTES.contracts.index);

    mockUseAuth.mockReturnValue(
      withSubscriptions(0, [
        { id: 1, is_active: true, is_contract_module_available: true },
      ]),
    );

    makeSut();

    const contractsButton = screen.getByText(/Contratos/i).closest('a');
    expect(contractsButton).toHaveAttribute('href', ROUTES.contracts.index);
  });

  it('marks SETTINGS as selected when pathname is SETTINGS', () => {
    const { usePathname } = require('next/navigation');
    usePathname.mockReturnValue(ROUTES.settings.index);

    makeSut();

    const settingsButton = screen.getByText(/Configurações/i).closest('a');
    expect(settingsButton).toHaveAttribute('href', ROUTES.settings.index);
  });

  it('marks HELP as selected when pathname is HELP', () => {
    const { usePathname } = require('next/navigation');
    usePathname.mockReturnValue(ROUTES.help);

    makeSut();

    const helpButton = screen.getByText(/Ajuda/i).closest('a');
    expect(helpButton).toHaveAttribute('href', ROUTES.help);
  });

  it('shows warning toast and sets href to root for unavailable modules (Analysis)', () => {
    mockUseAuth.mockReturnValue(
      withSubscriptions(0, [
        { id: 1, is_active: true, is_analyze_module_available: false },
      ]),
    );
    makeSut();

    const analysesLink = screen
      .getByText(/Análises/i)
      .closest('a') as HTMLAnchorElement;
    expect(analysesLink).toHaveAttribute('href', '/');

    fireEvent.click(analysesLink);

    expect(Toast).toHaveBeenCalledWith(
      'warning',
      expect.stringMatching(
        /Este módulo não está disponível no seu plano atual!/i,
      ),
    );
    expect(toggleDrawerOpen).not.toHaveBeenCalled();
  });

  it('shows warning toast and sets href to root for unavailable modules (Contracts)', () => {
    mockUseAuth.mockReturnValue(
      withSubscriptions(0, [
        { id: 1, is_active: true, is_contract_module_available: false },
      ]),
    );
    makeSut();

    const contractsLink = screen
      .getByText(/Contratos/i)
      .closest('a') as HTMLAnchorElement;
    expect(contractsLink).toHaveAttribute('href', '/');

    fireEvent.click(contractsLink);
    expect(Toast).toHaveBeenCalledWith(
      'warning',
      expect.stringMatching(
        /Este módulo não está disponível no seu plano atual!/i,
      ),
    );
    expect(toggleDrawerOpen).not.toHaveBeenCalled();
  });

  it('sets correct href and does not warn for available modules (Analysis)', () => {
    mockUseAuth.mockReturnValue(
      withSubscriptions(0, [
        { id: 1, is_active: true, is_analyze_module_available: true },
      ]),
    );
    mockUseDrawerContext.mockReturnValue({
      isDrawerOpen: true,
      toggleDrawerOpen,
    });

    makeSut();

    const analysesLink = screen
      .getByText(/Análises/i)
      .closest('a') as HTMLAnchorElement;
    expect(analysesLink).toHaveAttribute('href', ROUTES.analysis.index);
    fireEvent.click(analysesLink);
    expect(Toast).not.toHaveBeenCalled();
  });

  it('sets correct href and does not warn for available modules (Contracts)', () => {
    mockUseAuth.mockReturnValue(
      withSubscriptions(0, [
        { id: 1, is_active: true, is_contract_module_available: true },
      ]),
    );
    mockUseDrawerContext.mockReturnValue({
      isDrawerOpen: true,
      toggleDrawerOpen,
    });

    makeSut();

    const contractsLink = screen
      .getByText(/Contratos/i)
      .closest('a') as HTMLAnchorElement;
    expect(contractsLink).toHaveAttribute('href', ROUTES.contracts.index);
    fireEvent.click(contractsLink);
    expect(Toast).not.toHaveBeenCalled();
  });
});
