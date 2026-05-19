import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useContext,
  useState,
} from 'react';

import { sortDynamic } from '@/components/Dynamics/util';
import useFirstDataFetch from '@/hooks/useFirstDataFetch';
import { Toast } from '@/lib/Toast';
import { DynamicFieldTab } from '@/types/api/dynamicFieldTabs';

interface IModuleDynamicTabsContext {
  isLoadingTabs: boolean;
  dynamicTabs: Array<DynamicFieldTab>;
  setDynamicTabs: Dispatch<SetStateAction<Array<DynamicFieldTab>>>;
}

const ModuleDynamicTabsContext = createContext({} as IModuleDynamicTabsContext);

ModuleDynamicTabsContext.displayName = 'ModuleDynamicTabsContext';

interface IModuleDynamicTabsProvider {
  children: ReactNode;
  module?: string;
}

export const ModuleDynamicTabsProvider = ({
  children,
  module = 'analysis',
}: IModuleDynamicTabsProvider) => {
  const [dynamicTabs, setDynamicTabs] = useState<Array<DynamicFieldTab>>([]);

  const onSuccess = (responseDynamicTabs: Array<DynamicFieldTab>) => {
    const sortedTabs = sortDynamic(responseDynamicTabs).map((tab) => {
      const sortedGroups = sortDynamic(tab.groups).map((group) => {
        return { ...group, fields: sortDynamic(group.fields) };
      });

      return {
        ...tab,
        no_groups_dynamic_fields: sortDynamic(tab.no_groups_dynamic_fields),
        groups: sortedGroups,
      };
    });
    setDynamicTabs(sortedTabs);
  };

  const [, isLoadingTabs] = useFirstDataFetch<Array<DynamicFieldTab>>({
    url: `api/dynamic_field_tabs/?module=${module}`,
    onError: (error) => Toast('error', error.message),
    onSuccess,
  });

  return (
    <ModuleDynamicTabsContext.Provider
      value={{ dynamicTabs, setDynamicTabs, isLoadingTabs }}
    >
      {children}
    </ModuleDynamicTabsContext.Provider>
  );
};

export const useModuleDynamicTabs = () => {
  const context = useContext(ModuleDynamicTabsContext);

  if (!context)
    throw Error(
      'useModuleDynamicTabs must be used inside a ModuleDynamicTabsProvider',
    );

  return context;
};
