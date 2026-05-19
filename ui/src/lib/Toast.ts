import { toast, TypeOptions } from 'react-toastify';

function formatToastId(message: string) {
  return message.toLowerCase().replace(' ', '-');
}

function formatToastMessage(message: string) {
  return message.charAt(0).toUpperCase() + message.slice(1);
}

export function Toast(typeToast: TypeOptions, message: string) {
  const toastId = formatToastId(message);
  const _message = formatToastMessage(message);

  if (typeToast === 'default') {
    return toast(_message, { toastId });
  }

  return toast[typeToast](_message, { toastId });
}
