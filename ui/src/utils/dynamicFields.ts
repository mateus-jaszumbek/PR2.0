import { t } from '@/i18n';
import { DynamicFieldOption } from '@/types/api/dynamicFieldTabs';

export async function validateDynamicFields<
  F extends DynamicFieldOption,
  V extends Record<number, string | null>,
>(dynamicFields: F[], dynamicValues: V) {
  return new Promise<Record<number, string> | null>((resolve) => {
    const errors: Record<number, string> = {};

    dynamicFields.forEach((dynamicField) => {
      const dynamicValue = dynamicValues[dynamicField.id];

      if (!dynamicField.is_active) return;

      if (dynamicField.is_required && !dynamicValue) {
        errors[dynamicField.id] = t('Este campo é obrigatório');
      } else if (
        dynamicValue &&
        dynamicField.max_length < dynamicValue.length
      ) {
        errors[dynamicField.id] = t(
          'Este campo deve conter no máximo {{max}} caracteres',
          { max: dynamicField.max_length },
        );
      }
    });

    if (Object.values(errors).length > 0) {
      return resolve(errors);
    }

    return resolve(null);
  });
}
