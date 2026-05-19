import axios, { AxiosError } from 'axios';

import { t } from '@/i18n';
import { HTTP_STATUS_CODE } from '@/utils/constants';

type HandleErrorReturn<T> = [T, null] | [null, Error];
export type CustomErrorResponse = Record<string, string>;

export interface HandleErrorOptions {
  biddenMessage?: string;
}

/**
 * Handles errors for asynchronous functions, returning a tuple with the result or an error.
 *
 * @template T - The type of the result expected from the callback function.
 * @param callback - A function that returns a promise of type T.
 * @param options - Optional custom error messages for specific HTTP status codes.
 * @returns A promise that resolves to a tuple. The first element is the result of type T if the callback succeeds, or null if it fails. The second element is null if the callback succeeds, or an Error object if it fails.
 */
export async function handleErrorAsync<T>(
  callback: () => Promise<T>,
  options: HandleErrorOptions = {},
): Promise<HandleErrorReturn<T>> {
  try {
    const result = await callback();
    return [result, null];
  } catch (error) {
    let errorMessage = t('Ocorreu um erro, tente novamente mais tarde!');

    if (!error || (error instanceof Error && !error.message)) {
      return [null, new Error(errorMessage)];
    }

    if (!axios.isAxiosError(error)) {
      return [null, new Error((error as Error).message)];
    }

    const axiosError = error as AxiosError<CustomErrorResponse>;

    if (axiosError.response) {
      const { status, data } = axiosError.response;

      if (data?.detail) {
        errorMessage = data.detail;
      } else if (data) {
        errorMessage = getFirstErrorMessage(axiosError);
      } else if (status === HTTP_STATUS_CODE.BAD_REQUEST) {
        errorMessage = options.biddenMessage || errorMessage;
      } else if (status === HTTP_STATUS_CODE.UNAUTHORIZED) {
        errorMessage = options.biddenMessage || errorMessage;
      } else if (status === HTTP_STATUS_CODE.FORBIDDEN) {
        errorMessage =
          options.biddenMessage ||
          t('Você não está autorizado para fazer esse tipo de atividade.');
      } else if (status === HTTP_STATUS_CODE.CONFLICT) {
        errorMessage =
          options.biddenMessage ||
          t(
            'Ocorreu um erro de conflito. Verifique os dados e tente novamente.',
          );
      } else if (status === HTTP_STATUS_CODE.NOT_FOUND) {
        errorMessage = t(
          'O recurso solicitado não existe ou pode ter sido removido. ',
        );
      }
    } else if (axiosError.message) {
      errorMessage = axiosError.message;
    }

    return [null, new Error(errorMessage)];
  }
}

/**
 * Extracts the first error message from an AxiosError object.
 *
 * @param error - The AxiosError object containing the error response.
 * @returns The first error message as a string, or an empty string if no error message is found.
 */
export function getFirstErrorMessage(error: AxiosError<CustomErrorResponse>) {
  if (error.response?.data) {
    const errorMessages = Object.values(error.response.data).map((value) =>
      typeof value === 'string' ? value : (value as string[])[0],
    );
    return errorMessages[0];
  }

  return '';
}
