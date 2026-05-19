import axios from 'axios';
import { parseCookies, setCookie, destroyCookie } from 'nookies';

import {
  HTTP_STATUS_CODE,
  ONE_DAY_IN_SECONDS,
  ROUTES,
} from '@/utils/constants';

interface RefreshTokenResponse {
  access: string;
  refresh: string;
}

let isRefreshingToken = false;

export const setupApiClient = () => {
  const baseURL =
    process.env.NEXT_PUBLIC_BACKEND_URL ?? 'https://api.portalderepasse.com.br';

  const axiosInstance = axios.create({ baseURL });

  axiosInstance.interceptors.request.use(
    (config) => {
      const cookies = parseCookies();

      if (cookies['portalderepasse.token']) {
        config.headers.Authorization = `Bearer ${cookies['portalderepasse.token']}`;
      } else {
        config.headers.Authorization = '';
      }

      return config;
    },
    (error) => Promise.reject(error),
  );

  axiosInstance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const cookies = parseCookies();
      const refresh = cookies['portalderepasse.refresh'];
      const token = cookies['portalderepasse.token'];

      const needsRefresh = Boolean(
        error?.response?.status === HTTP_STATUS_CODE.FORBIDDEN &&
          refresh &&
          !token,
      );

      if (needsRefresh) {
        const originalConfig = error.config;

        if (!isRefreshingToken) {
          isRefreshingToken = true;

          try {
            const { data } = await axiosInstance.post<RefreshTokenResponse>(
              '/auth/jwt/refresh',
              { refresh },
            );

            setCookie(null, 'portalderepasse.token', data['access'], {
              maxAge: ONE_DAY_IN_SECONDS, // 1 day
              path: '/',
            });

            setCookie(null, 'portalderepasse.refresh', data['refresh'], {
              maxAge: ONE_DAY_IN_SECONDS * 7, // 7 days
              path: '/',
            });

            axiosInstance.defaults.headers.common['Authorization'] =
              `Bearer ${data['access']}`;

            return axiosInstance(originalConfig);
          } catch (refreshError) {
            destroyCookie(null, 'portalderepasse.token');
            destroyCookie(null, 'portalderepasse.refresh');

            if (typeof window !== 'undefined') {
              window.location.href = ROUTES.login;
            }

            return Promise.reject(refreshError);
          } finally {
            isRefreshingToken = false;
          }
        }
      }

      return Promise.reject(error);
    },
  );

  return axiosInstance;
};

export const api = setupApiClient();
