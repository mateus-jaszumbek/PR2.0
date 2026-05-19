import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import { ModuleType } from '@/contexts/Module/ModuleForm';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import { IModuleAttachment } from '@/types/api/module';
import { handleErrorAsync } from '@/utils/handlers';

interface IModuleAttachmentsContext {
  attachments: IModuleAttachment[] | null;
  setAttachments: Dispatch<SetStateAction<IModuleAttachment[] | null>>;
  isFetchingAttachments: boolean;
}

const ModuleAttachmentsContext = createContext({} as IModuleAttachmentsContext);
ModuleAttachmentsContext.displayName = 'ModuleAttachmentsContext';

interface IModuleAttachmentsProviderProps {
  children: ReactNode;
  moduleId?: number;
  module: ModuleType;
}

export const ModuleAttachmentsProvider = ({
  children,
  moduleId,
  module,
}: IModuleAttachmentsProviderProps) => {
  const [isFetchingAttachments, setIsFetchingAttachments] = useState(false);
  const [attachments, setAttachments] = useState<IModuleAttachment[] | null>(
    null,
  );

  const fetchAttachments = useCallback(
    async (moduleId: number) => {
      setIsFetchingAttachments(true);
      const [response, error] = await handleErrorAsync(async () => {
        const endpoint = `/api/${module}_attachments/?${module === 'analysis' ? 'analysis' : 'contract'}=${moduleId}`;
        const { data } = await api.get<IModuleAttachment[]>(endpoint);
        return data;
      }).finally(() => setIsFetchingAttachments(false));

      if (error) {
        Toast('error', error.message);
        setAttachments([]);
        return;
      }
      setAttachments(response);
    },
    [module],
  );

  useEffect(() => {
    if (attachments !== null || !moduleId) return;
    (async () => await fetchAttachments(moduleId))();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moduleId]);

  return (
    <ModuleAttachmentsContext.Provider
      value={{ attachments, setAttachments, isFetchingAttachments }}
    >
      {children}
    </ModuleAttachmentsContext.Provider>
  );
};

export const useModuleAttachments = () => {
  const context = useContext(ModuleAttachmentsContext);

  if (!context) {
    throw new Error(
      'useModuleAttachments must be used inside an ModuleAttachmentsProvider',
    );
  }

  return context;
};
