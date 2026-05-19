import {
  createContext,
  Dispatch,
  FC,
  ReactNode,
  SetStateAction,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import { DynamicFieldOption } from '@/types/api/dynamicFieldTabs';
import { IModuleDynamicFieldValue } from '@/types/api/module';

export type ModuleFieldValue = Record<number, string | null>;
type ModuleFieldError = Record<number, string>;

interface IModuleFieldValuesContext {
  fieldValues: ModuleFieldValue;
  setFieldValues: Dispatch<SetStateAction<ModuleFieldValue>>;
  fieldErrors: ModuleFieldError;
  setFieldErrors: Dispatch<SetStateAction<ModuleFieldError>>;
}

const ModuleFieldValuesContext = createContext({} as IModuleFieldValuesContext);
ModuleFieldValuesContext.displayName = 'ModuleFieldValuesContext';

interface IModuleFieldValuesProviderProps {
  children: ReactNode;
  dynamicFieldValues: IModuleDynamicFieldValue[];
  dynamicFields: DynamicFieldOption[];
  isEditingModule: boolean;
}

export const ModuleFieldValuesProvider: FC<IModuleFieldValuesProviderProps> = ({
  children,
  dynamicFieldValues,
  dynamicFields,
  isEditingModule,
}) => {
  const [fieldValues, setFieldValues] = useState<ModuleFieldValue>({});
  const [fieldErrors, setFieldErrors] = useState<ModuleFieldError>({});

  const fieldsWithDefaultValues = dynamicFields.reduce<ModuleFieldValue>(
    (acc, { id, default_value }) => {
      if (default_value) {
        acc[id] = default_value;
      }
      return acc;
    },
    {},
  );

  const parseDynamicValues = useCallback(
    (dynamicFieldValues: IModuleDynamicFieldValue[]) =>
      dynamicFieldValues.reduce<ModuleFieldValue>((acc, { field, value }) => {
        const fieldId = typeof field === 'number' ? field : field.id;
        acc[fieldId] = value;
        return acc;
      }, {}),
    [],
  );

  useEffect(() => {
    if (isEditingModule) {
      setFieldValues(parseDynamicValues(dynamicFieldValues));
    } else if (dynamicFieldValues) {
      setFieldValues({
        ...fieldsWithDefaultValues,
        ...parseDynamicValues(dynamicFieldValues),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dynamicFieldValues]);

  return (
    <ModuleFieldValuesContext.Provider
      value={{ fieldValues, setFieldValues, fieldErrors, setFieldErrors }}
    >
      {children}
    </ModuleFieldValuesContext.Provider>
  );
};

export const useModuleFieldValues = () => {
  const context = useContext(ModuleFieldValuesContext);

  if (!context) {
    throw Error(
      'useModuleFieldValues must be used inside a ModuleFieldValuesProvider',
    );
  }

  const updateValue = useCallback(
    (fieldId: number, newValue: string | null) => {
      context.setFieldErrors((prev) => {
        const { [fieldId]: _removed, ...rest } = prev;
        return rest;
      });
      context.setFieldValues((prev) => ({ ...prev, [fieldId]: newValue }));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return { ...context, updateValue };
};
