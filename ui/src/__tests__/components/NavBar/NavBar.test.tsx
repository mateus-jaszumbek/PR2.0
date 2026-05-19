import { NavBar } from '@/components/NavBar';
import { render, screen, fireEvent } from '@/utils/testUtils';

jest.mock('react-i18next', () => ({
  __esModule: true,
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, any>) => {
      if (typeof key !== 'string') return key as any;
      if (opts && typeof opts.name === 'string') {
        return key.replace('{{name}}', opts.name);
      }
      return key;
    },
  }),
}));

jest.mock('next/image', () => ({
  __esModule: true,
  default: (props: any) => {
    const { src, alt, priority: _priority, fill: _fill, ...imgProps } = props;
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={typeof src === 'string' ? src : 'mock-src'}
        alt={alt}
        {...imgProps}
      />
    );
  },
}));

jest.mock('next/navigation', () => {
  const actual = jest.requireActual('next/navigation');
  return {
    ...actual,
    usePathname: jest.fn(() => '/'),
    useRouter: jest.fn(() => ({ push: jest.fn(), replace: jest.fn() })),
  };
});

jest.mock('@/contexts/DrawerContext', () => ({
  __esModule: true,
  useDrawerContext: jest.fn(() => ({ toggleDrawerOpen: jest.fn() })),
}));

jest.mock('@/contexts/AuthContext', () => {
  const actual = jest.requireActual('@/contexts/AuthContext');
  return {
    __esModule: true,
    ...actual,
    useAuth: jest.fn(() => ({
      user: {
        name: 'John',
        avatar: '',
        membership: { company: { logo: '', display_name: 'ACME' } },
      },
    })),
  };
});

function makeSut(options?: {
  pathname?: string;
  user?: Partial<{
    avatar: string | null;
    membership: { company: { logo?: string; display_name?: string } };
  }>;
  drawer?: Partial<{ toggleDrawerOpen: jest.Mock }>;
  router?: Partial<{ push: jest.Mock; replace: jest.Mock }>;
}) {
  const { usePathname, useRouter } = require('next/navigation');
  if (options?.pathname) {
    usePathname.mockReturnValue(options.pathname);
  }
  if (options?.router) {
    useRouter.mockReturnValue({
      push: options.router.push || jest.fn(),
      replace: options.router.replace || jest.fn(),
    });
  }

  const { useDrawerContext } = require('@/contexts/DrawerContext');
  if (options?.drawer) {
    useDrawerContext.mockReturnValue({
      toggleDrawerOpen: options.drawer.toggleDrawerOpen || jest.fn(),
    });
  }

  const { useAuth } = require('@/contexts/AuthContext');
  if (options?.user) {
    useAuth.mockReturnValue({
      user: {
        name: 'John',
        avatar: options.user.avatar ?? '',
        membership: {
          company: {
            logo: options.user.membership?.company.logo ?? '',
            display_name:
              options.user.membership?.company.display_name ?? 'ACME',
          },
        },
      },
    });
  }

  render(<NavBar />);

  return { usePathname, useRouter, useDrawerContext, useAuth };
}

describe('<NavBar />', () => {
  beforeEach(() => jest.clearAllMocks());

  it('calls toggleDrawerOpen when menu button is clicked', () => {
    const toggleDrawerOpen = jest.fn();
    makeSut({ drawer: { toggleDrawerOpen } });

    const menuButton = screen.getByRole('button', { name: /open drawer/i });
    fireEvent.click(menuButton);

    expect(toggleDrawerOpen).toHaveBeenCalled();
  });

  it('renders default portal logo alt when no company logo', () => {
    makeSut({ user: { membership: { company: { logo: '' } } } });
    expect(screen.getByAltText('Logo portal de repasse')).toBeInTheDocument();
  });

  it('renders company logo alt when logo is present', () => {
    makeSut({
      user: {
        membership: {
          company: { logo: 'http://logo.png', display_name: 'ACME' },
        },
      },
    });
    expect(screen.getByAltText('ACME logo')).toBeInTheDocument();
  });

  it('clicking logo on /home uses replace', () => {
    const mockReplace = jest.fn();
    makeSut({ pathname: '/home', router: { replace: mockReplace } });

    const img = screen.getByAltText(/logo portal de repasse|.+ logo/i);
    const logoButton = img.closest('button') as HTMLButtonElement;
    fireEvent.click(logoButton);

    expect(mockReplace).toHaveBeenCalledWith('/home');
  });

  it('clicking logo outside /home uses push', () => {
    const mockPush = jest.fn();
    makeSut({ pathname: '/analises', router: { push: mockPush } });

    const img = screen.getByAltText(/logo portal de repasse|.+ logo/i);
    const logoButton = img.closest('button') as HTMLButtonElement;
    fireEvent.click(logoButton);

    expect(mockPush).toHaveBeenCalledWith('/home');
  });

  it('clicking account avatar on /meu-perfil uses replace', () => {
    const mockReplace = jest.fn();
    makeSut({ pathname: '/meu-perfil', router: { replace: mockReplace } });

    const accountButton = screen.getByRole('button', {
      name: /account of current user/i,
    });
    fireEvent.click(accountButton);

    expect(mockReplace).toHaveBeenCalledWith('/meu-perfil');
  });

  it('clicking account avatar outside /meu-perfil uses push', () => {
    const mockPush = jest.fn();
    makeSut({ pathname: '/home', router: { push: mockPush } });

    const accountButton = screen.getByRole('button', {
      name: /account of current user/i,
    });
    fireEvent.click(accountButton);

    expect(mockPush).toHaveBeenCalledWith('/meu-perfil');
  });
});
