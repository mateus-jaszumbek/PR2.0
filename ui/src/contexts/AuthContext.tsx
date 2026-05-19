import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  Suspense,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  useTransition,
} from 'react';

import { useRouter, useSearchParams } from 'next/navigation';
import { destroyCookie, parseCookies, setCookie } from 'nookies';

import { useChangeI18nLanguage } from '@/hooks/useChangeI18nLanguage';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { ICompany } from '@/types/api/companies';
import { IUser } from '@/types/api/users';
import { isAllowedNextURL } from '@/utils';
import { ONE_DAY_IN_SECONDS, ROUTES } from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';

interface IAuthContext {
  user: IUser | null;
  setUser: Dispatch<SetStateAction<IUser | null>>;
}

const AuthContext = createContext<IAuthContext>({} as IAuthContext);
AuthContext.displayName = 'AuthContext';

interface IAuthProvider {
  children: ReactNode;
}

export const AuthProvider = ({ children }: IAuthProvider) => {
  const changeLanguage = useChangeI18nLanguage();
  const [user, setUser] = useState<IUser | null>(null);

  useLayoutEffect(() => {
    if (parseCookies()['portalderepasse.token']) {
      (async function () {
        const [userData, userError] = await handleErrorAsync(async () => {
          const { data } = await api.get<IUser>('/auth/users/me/');
          return data;
        });

        if (userError) {
          Toast('error', userError.message);
          return;
        }

        setUser(userData);
      })();
    }
  }, []);

  useEffect(() => {
    if (user?.language_preference) {
      changeLanguage(user.language_preference);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  return (
    <Suspense>
      <AuthContext.Provider value={{ user, setUser }}>
        {children}
      </AuthContext.Provider>
    </Suspense>
  );
};

type SignInCredentials = {
  email: string;
  password: string;
};

type JWTResponse = {
  access: string;
  refresh: string;
};

interface UseAuthReturn {
  user: IUser | null;
  isAuthenticated: boolean;
  updateUserCompany: (updatedCompany: Partial<ICompany>) => void;
  updateUser: (updatedUser: Partial<IUser>) => void;
  signIn: (credentials: SignInCredentials) => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuth = (): UseAuthReturn => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const context = useContext(AuthContext);
  const [isSignOutRedirectPending, startTransition] = useTransition();

  if (!context) throw new Error('useAuth must be used within a AuthProvider');

  const next_url = decodeURIComponent(searchParams.get('next_url') || '');

  const isAuthenticated = !!context.user?.name;

  const updateUser = (updatedUser: Partial<IUser>) => {
    context.setUser((previousData) => {
      if (!previousData) return null;
      return { ...previousData, ...updatedUser };
    });
  };

  const updateUserCompany = (updatedCompany: Partial<ICompany>) => {
    context.setUser((previousData) => {
      if (!previousData) return null;
      return {
        ...previousData,
        membership: {
          ...previousData.membership,
          company: { ...previousData.membership.company, ...updatedCompany },
        },
      };
    });
  };

  const signIn = async (credentials: SignInCredentials) => {
    const [loginData, loginError] = await handleErrorAsync(async () => {
      const { data } = await api.post<JWTResponse>(
        '/auth/jwt/create',
        credentials,
      );

      return data;
    });

    if (loginError) {
      Toast('error', loginError.message);
      return;
    }

    setCookie(null, 'portalderepasse.token', loginData['access'], {
      maxAge: ONE_DAY_IN_SECONDS, // 1 day
      path: '/',
    });

    setCookie(null, 'portalderepasse.refresh', loginData['refresh'], {
      maxAge: ONE_DAY_IN_SECONDS * 7, // 7 days
      path: '/',
    });

    api.defaults.headers.common['Authorization'] =
      `Bearer ${loginData['access']}`;

    const [userData, userError] = await handleErrorAsync(async () => {
      const { data } = await api.get<IUser>('/auth/users/me/');
      return data;
    });

    if (userError) {
      Toast('error', userError.message);
      return;
    }

    context.setUser(userData);

    if (next_url && isAllowedNextURL(next_url)) {
      router.push(next_url);
      return;
    }

    router.push(ROUTES.home);
  };

  const signOut = async () => {
    return new Promise<void>((resolve) => {
      destroyCookie(undefined, 'portalderepasse.token', {
        path: '/',
      });
      destroyCookie(undefined, 'portalderepasse.refresh', {
        path: '/',
      });

      startTransition(() => {
        router.push(ROUTES.login);
        resolve();
      });
    });
  };

  useEffect(() => {
    if (!isSignOutRedirectPending && !parseCookies()['portalderepasse.token']) {
      context.setUser(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSignOutRedirectPending]);

  useEffect(() => {
    changeApiLanguageHeader(context.user?.language_preference);
  }, [context.user?.language_preference]);

  return {
    user: context.user,
    isAuthenticated,
    updateUserCompany,
    updateUser,
    signIn,
    signOut,
  };
};

const changeApiLanguageHeader = (language?: string) => {
  if (!language) return;
  const [languageCode, countryCode] = language.split(/[-_]/);

  const formattedLanguages = () => {
    let lng = languageCode?.toLocaleLowerCase(language);
    if (countryCode) lng += `-${countryCode?.toLocaleUpperCase(language)}`;
    return reorderArray(navigator.languages, lng);
  };

  api.interceptors.request.use((config) => {
    config.headers.set('Accept-Language', formattedLanguages());
    return config;
  });
};

function reorderArray(arr: readonly string[], target: string): string[] {
  const filteredArray = arr.filter((item) => item !== target);
  return [target, ...filteredArray];
}

export type { SignInCredentials, JWTResponse, UseAuthReturn };
