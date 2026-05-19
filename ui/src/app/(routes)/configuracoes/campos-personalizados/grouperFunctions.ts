import { AxiosInstance } from 'axios';
import { t } from 'i18next';

import { Toast } from '@/lib/Toast';
import {
  DynamicFieldGroup,
  DynamicFieldTab,
} from '@/types/api/dynamicFieldTabs';
import { HandleErrorOptions } from '@/utils/handlers';

export const deleteGrouper = async (
  grouper: DynamicFieldGroup,
  setIsLoadingEdit: (loading: boolean) => void,
  setDynamicTabs: React.Dispatch<React.SetStateAction<DynamicFieldTab[]>>,
  setIsOpenDeleteGroup: (open: boolean) => void,
  api: AxiosInstance,
  handleErrorAsync: (
    fn: () => Promise<any>,
    options?: HandleErrorOptions,
  ) => Promise<[any, any]>,
) => {
  setIsLoadingEdit(true);

  const [_, error] = await handleErrorAsync(
    async () => {
      await api.delete(`/api/dynamic_field_groups/${grouper.id}/`);
    },
    {
      biddenMessage: t(
        'Não é possível excluir agrupador, pois ele possui campos associados. Remova-os antes de excluí-lo.',
      ),
    },
  );

  if (error) {
    Toast('error', error.message);
    setIsLoadingEdit(false);
    return;
  }

  setDynamicTabs((prevTabs: DynamicFieldTab[]): DynamicFieldTab[] =>
    prevTabs.map(
      (tab: DynamicFieldTab): DynamicFieldTab => ({
        ...tab,
        groups:
          tab.groups?.filter(
            (group: DynamicFieldGroup): boolean => group.id !== grouper.id,
          ) || [],
      }),
    ),
  );

  Toast('success', t('Agrupador excluído com sucesso'));
  setIsLoadingEdit(false);
  setIsOpenDeleteGroup(false);
};
