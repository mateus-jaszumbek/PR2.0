import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useCallback,
  useContext,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';

import { api } from '@/services/api';
import { ICustomerDocument } from '@/types/api/customers';
import { IModuleDocument } from '@/types/api/module';
import { handleErrorAsync } from '@/utils/handlers';
import { validateChangedDocuments } from '@/utils/module';

type TChangedDocument = {
  issued_at?: Date;
  expires_at?: Date;
  dynamicField: number;
  model: 'analysis' | 'contract' | 'customer';
  objectId: number;
};

type TChangedDocumentError = { issued_at?: string; expires_at?: string };

export type ChangedDocuments = Record<number, TChangedDocument>;
export type ChangedDocumentsErrors = Record<number, TChangedDocumentError>;

interface IModuleChangedDocumentsContext {
  changedDocuments: ChangedDocuments;
  setChangedDocuments: Dispatch<SetStateAction<ChangedDocuments>>;
  changedDocumentsErrors: ChangedDocumentsErrors;
  setChangedDocumentsErrors: Dispatch<SetStateAction<ChangedDocumentsErrors>>;
}

const ModuleChangedDocumentsContext = createContext(
  {} as IModuleChangedDocumentsContext,
);
ModuleChangedDocumentsContext.displayName = 'ModuleChangedDocumentsContext';

interface IModuleChangedDocumentsProviderProps {
  children: ReactNode;
}

export const ModuleChangedDocumentsProvider = ({
  children,
}: IModuleChangedDocumentsProviderProps) => {
  const [changedDocumentsErrors, setChangedDocumentsErrors] =
    useState<ChangedDocumentsErrors>({});
  const [changedDocuments, setChangedDocuments] = useState<ChangedDocuments>(
    {},
  );

  return (
    <ModuleChangedDocumentsContext.Provider
      value={{
        changedDocuments,
        setChangedDocuments,
        changedDocumentsErrors,
        setChangedDocumentsErrors,
      }}
    >
      {children}
    </ModuleChangedDocumentsContext.Provider>
  );
};

export const useModuleChangedDocuments = () => {
  const { t } = useTranslation();
  const context = useContext(ModuleChangedDocumentsContext);

  if (!context) {
    throw new Error(
      'useModuleChangedDocuments must be used inside an ModuleChangedDocumentsProvider',
    );
  }

  const changeDocument = useCallback(
    (documentId: number, info: TChangedDocument) => {
      context.setChangedDocumentsErrors((prevErrors) => {
        const { [documentId]: _, ...rest } = prevErrors;
        return rest;
      });

      context.setChangedDocuments((prevDocs) => ({
        ...prevDocs,
        [documentId]: {
          ...prevDocs[documentId],
          ...info,
        },
      }));
    },
    [context],
  );

  const updateAllChangedDocuments = useCallback(
    async (documents: (IModuleDocument | ICustomerDocument)[]) => {
      const validationErrors = await validateChangedDocuments(
        context.changedDocuments,
      );

      if (validationErrors) {
        context.setChangedDocumentsErrors(validationErrors);
        const message = t(
          'Erros encontrados nos campos. Corrija antes de salvar as alterações',
        );
        throw Error(message);
      }

      const [response, error] = await handleErrorAsync(async () => {
        const createDocumentsRequests = (
          documentsEntries: [string, TChangedDocument][],
        ) => {
          return documentsEntries.map(([docId, docEntry]) => {
            const { expires_at, issued_at, dynamicField, model, objectId } =
              docEntry;
            const prevDoc = documents.find(({ id }) => id === Number(docId));
            return api.post<IModuleDocument>('/api/documents/', {
              model,
              expires_at: expires_at || prevDoc?.expires_at,
              issued_at: issued_at || prevDoc?.issued_at,
              dynamic_field: dynamicField,
              object_id: objectId,
              previous_document: Number(docId),
            });
          });
        };

        const allDocuments = Object.entries(context.changedDocuments);
        const moduleDocuments = allDocuments.filter(
          ([, { model }]) => model !== 'customer',
        );
        const customersDocuments = allDocuments.filter(
          ([, { model }]) => model === 'customer',
        );
        const requests = [
          ...createDocumentsRequests(moduleDocuments),
          ...createDocumentsRequests(customersDocuments),
        ];

        const results = await Promise.all(requests);
        return results.map((res) => res.data);
      });

      if (error) {
        throw Error(error.message);
      }

      context.setChangedDocuments({});
      return response;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [context],
  );

  return {
    changedDocuments: context.changedDocuments,
    changedDocumentsErrors: context.changedDocumentsErrors,
    changeDocument,
    updateAllChangedDocuments,
  };
};
