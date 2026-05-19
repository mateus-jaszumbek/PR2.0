import { useState, useEffect, Dispatch, SetStateAction } from 'react';
import { Controller, FieldValues, useFormContext } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { updateFieldEverywhere } from '@/app/(routes)/configuracoes/campos-personalizados/fieldFunctions';
import CustomForm from '@/components/ReactHookForm/CustomForm';
import CustomFormInputMask from '@/components/ReactHookForm/CustomFormInputMask';
import CustomFormPhoneInput from '@/components/ReactHookForm/CustomFormPhoneInput';
import CustomSelect from '@/components/ReactHookForm/CustomSelect';
import CustomTextField from '@/components/ReactHookForm/CustomTextField';
import { useLoading } from '@/contexts/LoadingContext';
import { Toast } from '@/lib/Toast';
import { api } from '@/services/api';
import {
  DynamicFieldOption,
  DynamicFieldTab,
  DynamicFieldTypeEnum,
} from '@/types/api/dynamicFieldTabs';
import {
  baseCurrencySlotProps,
  decimalOnlySlotProps,
  inputCnpjMask,
  inputCpfMask,
  integerOnlySlotProps,
  withCustomBRPhoneCountry,
} from '@/utils/constants';
import { handleErrorAsync } from '@/utils/handlers';
import { newFieldSchema } from '@/validators/newField';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AccessTime,
  CheckBoxOutlined,
  Clear,
  Close,
  DateRangeOutlined,
  DocumentScannerOutlined,
  EmailOutlined,
  FormatLineSpacingOutlined,
  MonetizationOnOutlined,
  PermIdentityOutlined,
  PhoneOutlined,
  TextFields,
} from '@mui/icons-material';
import {
  Box,
  Button,
  Checkbox,
  Divider,
  FormControlLabel,
  IconButton,
  InputAdornment,
  MenuItem,
  Modal,
  Typography,
  keyframes,
} from '@mui/material';
import Grid from '@mui/material/Grid2';
import { DatePicker, DateTimePicker, TimePicker } from '@mui/x-date-pickers';

const shake = keyframes`
  0% { transform: translate(1px, 1px) rotate(0deg); }
  10% { transform: translate(-1px, -2px) rotate(-1deg); }
  20% { transform: translate(-3px, 0px) rotate(1deg); }
  30% { transform: translate(3px, 2px) rotate(0deg); }
  40% { transform: translate(1px, -1px) rotate(1deg); }
  50% { transform: translate(-1px, 2px) rotate(-1deg); }
  60% { transform: translate(-3px, 1px) rotate(0deg); }
  70% { transform: translate(3px, 1px) rotate(-1deg); }
  80% { transform: translate(-1px, -1px) rotate(1deg); }
  90% { transform: translate(1px, 2px) rotate(0deg); }
  100% { transform: translate(1px, -2px) rotate(-1deg); }
`;

interface FilterClientsProps {
  open: boolean;
  handleClose: () => void;
  editField: DynamicFieldOption | null;
  dynamicTabs: DynamicFieldTab[];
  setDynamicTabs: Dispatch<SetStateAction<DynamicFieldTab[]>>;
  setAssignedFields: Dispatch<SetStateAction<DynamicFieldOption[]>>;
  setAvailableFields: Dispatch<SetStateAction<DynamicFieldOption[]>>;
  setAccordionFields: Dispatch<
    SetStateAction<Record<string, DynamicFieldOption[]>>
  >;
}

const TOTAL_COLUMNS = 3;

interface NewFieldFromProps {
  isSubmitting: boolean;
  dynamicTabs: DynamicFieldTab[];
  editField?: DynamicFieldOption | null;
}

export default function NewField({
  open,
  handleClose,
  editField,
  dynamicTabs,
  setDynamicTabs,
  setAssignedFields,
  setAvailableFields,
  setAccordionFields,
}: FilterClientsProps) {
  const { t } = useTranslation();
  const { setIsLoading } = useLoading();

  const availableFields =
    dynamicTabs
      .find((tab) => tab.id === (editField?.tab ?? 0))
      ?.no_groups_dynamic_fields?.filter((field) => !field.is_active) || [];

  const initialValues = {
    name: editField?.name || '',
    type: editField?.type || '',
    position: 0,
    select_options: editField?.select_options || [],
    max_length: 255,
    module: '',
    is_required: editField?.is_required || false,
    is_list_display: false,
    default_value: editField?.default_value || '',
    columns_count: editField?.columns_count || 0,
    tab: editField?.tab || 0,
    group: editField?.group || 0,
    editable: editField?.editable || true,
    is_active: editField?.is_active || true,
    description: editField?.description || '',
    dependencies: '',
  };

  const handleSubmitForm = async (fieldValues: FieldValues) => {
    if (!editField) {
      if (fieldValues.group === 0 && fieldValues.tab) {
        fieldValues.group = null;
        const selectedTab = dynamicTabs.find(
          (tab) => tab.id === fieldValues.tab,
        );
        if (selectedTab) {
          fieldValues.position =
            selectedTab.no_groups_dynamic_fields.length + 1;
        }
      } else {
        const selectedGroup = dynamicTabs
          .flatMap((tab) => tab.groups)
          .find((group) => group.id === fieldValues.group);
        if (selectedGroup) {
          fieldValues.position = selectedGroup.fields.length + 1;
        }
      }
    } else {
      if (fieldValues.group === 0 && fieldValues.tab) {
        fieldValues.group = null;
        const selectedTab = dynamicTabs.find(
          (tab) => tab.id === fieldValues.tab,
        );
        if (selectedTab) {
          fieldValues.position = editField.position;
        }
      } else {
        const selectedGroup = dynamicTabs
          .flatMap((tab) => tab.groups)
          .find((group) => group.id === fieldValues.group);
        if (selectedGroup) {
          fieldValues.position = editField.position;
        }
      }
    }

    fieldValues.module = dynamicTabs[0].module;

    if (editField) {
      if (availableFields.some(({ id }) => id === editField.id)) {
        fieldValues.is_active = false;
      }

      setIsLoading(true);
      const [updatedDynamicField, updatedDynamicFieldError] =
        await handleErrorAsync(async () => {
          return await api.put(
            `/api/dynamic_fields/${editField.id}/`,
            fieldValues,
          );
        });

      if (updatedDynamicFieldError) {
        Toast('error', updatedDynamicFieldError.message);
        setIsLoading(false);
        return;
      }

      const updatedField = {
        ...fieldValues,
        ...updatedDynamicField.data,
        is_active: editField.is_active ?? updatedDynamicField.data.is_active,
      } as DynamicFieldOption;

      updateFieldEverywhere(
        updatedField,
        setAssignedFields,
        setAvailableFields,
        setAccordionFields,
        setDynamicTabs,
      );

      setIsLoading(false);

      Toast('success', t('Campo atualizado com sucesso!'));
    } else {
      setIsLoading(true);
      const [newDynamicFields, newDynamicFieldsError] = await handleErrorAsync(
        async () => await api.post(`/api/dynamic_fields/`, fieldValues),
      );

      if (newDynamicFieldsError) {
        Toast('error', newDynamicFieldsError.message);
        setIsLoading(false);
        return;
      }

      const newField = {
        ...fieldValues,
        ...newDynamicFields.data,
      } as DynamicFieldOption;

      updateFieldEverywhere(
        newField,
        setAssignedFields,
        setAvailableFields,
        setAccordionFields,
        setDynamicTabs,
      );

      setIsLoading(false);
      Toast('success', t('Campo criado com sucesso!'));
    }

    handleClose();
  };

  return (
    <Modal open={open} onClose={handleClose}>
      <Box
        sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: { xs: '100%', md: 900 },
          bgcolor: 'background.paper',
          boxShadow: 24,
          borderRadius: { xs: 0, md: '28px' },
        }}
      >
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '24px',
            width: '100%',
          }}
        >
          <Typography sx={{ fontSize: '20px', fontWeight: 'medium' }}>
            {editField ? t('Editar campo') : t('Novo campo')}
          </Typography>
          <IconButton sx={{ p: 0 }} color="inherit" onClick={handleClose}>
            <Close />
          </IconButton>
        </Box>
        <Divider />

        <CustomForm
          onSubmit={handleSubmitForm}
          defaultValues={initialValues}
          resolver={zodResolver(newFieldSchema)}
          display="flex"
          flexDirection="column"
          flex={1}
          gap={2}
          sx={{
            maxHeight: 600,
            overflowY: 'auto',
          }}
        >
          {({ formState: { isSubmitting } }) => (
            <NewFieldForm
              isSubmitting={isSubmitting}
              dynamicTabs={dynamicTabs}
              editField={editField}
            />
          )}
        </CustomForm>
      </Box>
    </Modal>
  );
}

const NewFieldForm = ({
  isSubmitting,
  dynamicTabs,
  editField,
}: NewFieldFromProps) => {
  const { t } = useTranslation();
  const {
    watch,
    control,
    trigger,
    setValue,
    clearErrors,
    formState: { errors },
  } = useFormContext();
  const [shaking, setShaking] = useState(false);

  const selectedTabId = watch('tab');
  const fieldType = watch('type') as DynamicFieldTypeEnum;
  const selectOptions = watch('select_options') as string[];
  const isDocumentField = fieldType === DynamicFieldTypeEnum.Document;

  const currentTab = dynamicTabs.find(({ id }) => id === selectedTabId);
  const groupOptions = [
    { value: 0, label: 'Nenhum agrupador' },
    ...(currentTab?.groups.map(({ id, name }) => ({
      value: id,
      label: name,
    })) ?? []),
  ];

  const columnsArray = new Array(TOTAL_COLUMNS).fill(0).map((_, i) => i + 1);

  const fieldOptionsMapping: Record<DynamicFieldTypeEnum, string> = {
    text: t('Texto'),
    date: t('Data'),
    datetime: 'Data/Horário',
    time: t('Horário'),
    checkbox: t('Checkbox'),
    boolean: t('Verdadeiro ou falso'),
    currency: t('Moeda'),
    cpf: t('CPF'),
    cnpj: t('CNPJ'),
    select: t('Opções pré-cadastradas'),
    integer: t('Número inteiro'),
    decimal: t('Número decimal'),
    phone: t('Telefone'),
    email: t('E-mail'),
    document: t('Documentos'),
  };

  const listTab = dynamicTabs
    .filter(({ name, is_mandatory }) => {
      if (is_mandatory) return false;
      return isDocumentField ? name === 'Documentos' : name !== 'Documentos';
    })
    .map((tab) => ({ value: tab.id, label: tab.name }));

  const defaultFieldHelperText = t(
    'Valor definido como padrão para novos formulários, o usuário poderá editar antes de enviar o formulário.',
  );

  const handleAddSelectOption = () => {
    const newOption = watch('select_options_input')?.trim();
    if (newOption && !selectOptions.includes(newOption)) {
      setValue('select_options', [...selectOptions, newOption]);
    }
    setValue('select_options_input', '');
  };

  const handleRemoveSelectOption = (option: string) => {
    if (watch('default_value') === option) {
      setValue('default_value', '', { shouldValidate: true });
    }
    const updatedOptions = selectOptions.filter((item) => item !== option);
    setValue('select_options', updatedOptions);
  };

  const fieldConfigMapping: { [key: string]: JSX.Element } = {
    date: (
      <Controller
        name="default_value"
        control={control}
        render={({ field, fieldState }) => (
          <DatePicker
            value={field.value ? new Date(field.value) : null}
            onChange={(date) => {
              const dateString = date ? date.toISOString() : '';
              field.onChange(dateString);
              clearErrors('default_value');
            }}
            label={t('Valor inicial')}
            slotProps={{
              desktopPaper: {
                sx: { boxShadow: '0px 0px 10px rgba(0, 0, 0, 0.2)' },
              },
              inputAdornment: { position: 'end', sx: { pr: 1 } },
              openPickerIcon: { sx: { fontSize: 18 } },
              textField: {
                fullWidth: true,
                variant: 'standard',
                error: !!fieldState.error,
                helperText: fieldState.error?.message,
                onBlur: () => trigger('default_value'),
              },
            }}
          />
        )}
      />
    ),
    datetime: (
      <Controller
        name="default_value"
        control={control}
        render={({ field, fieldState }) => (
          <DateTimePicker
            value={field.value ? new Date(field.value) : null}
            onChange={(date) => {
              const dateString = date ? date.toISOString() : '';
              field.onChange(dateString);
              clearErrors('default_value');
            }}
            label={t('Valor inicial')}
            slotProps={{
              desktopPaper: {
                sx: { boxShadow: '0px 0px 10px rgba(0, 0, 0, 0.2)' },
              },
              inputAdornment: { position: 'end', sx: { pr: 1 } },
              openPickerIcon: { sx: { fontSize: 18 } },
              textField: {
                fullWidth: true,
                variant: 'standard',
                error: !!fieldState.error,
                helperText: fieldState.error?.message,
                onBlur: () => trigger('default_value'),
              },
            }}
          />
        )}
      />
    ),
    time: (
      <Controller
        name="default_value"
        control={control}
        render={({ field, fieldState }) => (
          <TimePicker
            value={field.value ? new Date(`1970-01-01T${field.value}`) : null}
            onChange={(date) => {
              const timeString = date ? date.toTimeString().split(' ')[0] : '';
              field.onChange(timeString);
              clearErrors('default_value');
            }}
            label={t('Valor inicial')}
            slotProps={{
              desktopPaper: {
                sx: { boxShadow: '0px 0px 10px rgba(0, 0, 0, 0.2)' },
              },
              inputAdornment: { position: 'end', sx: { pr: 1 } },
              openPickerIcon: { sx: { fontSize: 18 } },
              textField: {
                fullWidth: true,
                variant: 'standard',
                error: !!fieldState.error,
                helperText: fieldState.error?.message,
                onBlur: () => trigger('default_value'),
              },
            }}
          />
        )}
      />
    ),
    checkbox: (
      <FormControlLabel
        sx={{ '& .MuiFormControlLabel-label': { fontSize: '12px' } }}
        control={
          <Checkbox
            size="small"
            checked={watch('default_value') === 'true'}
            onChange={(e) =>
              setValue('default_value', e.target.checked ? 'true' : 'false', {
                shouldValidate: true,
              })
            }
          />
        }
        label={t('Marcado por padrão')}
      />
    ),
    boolean: (
      <>
        <Typography sx={{ fontSize: '12px', marginY: 2 }}>
          {t('Valor inicial')}
        </Typography>
        <Box display="flex" gap={2}>
          <Button
            variant={
              watch('default_value') === 'true' ? 'contained' : 'outlined'
            }
            onClick={() => {
              setValue('default_value', 'true', { shouldValidate: true });
              clearErrors('default_value');
            }}
          >
            {t('Sim')}
          </Button>
          <Button
            variant={
              watch('default_value') === 'false' ? 'contained' : 'outlined'
            }
            onClick={() => {
              setValue('default_value', 'false', { shouldValidate: true });
              clearErrors('default_value');
            }}
          >
            {t('Não')}
          </Button>
        </Box>
      </>
    ),
    currency: (
      <Controller
        name="default_value"
        control={control}
        render={({ field }) => (
          <CustomTextField
            name="default_value"
            sx={{ mt: 4 }}
            label={t('Valor inicial')}
            slotProps={baseCurrencySlotProps}
            fullWidth
            value={field.value}
            onChange={(e) => field.onChange(e.target.value.toString())}
            helperText={defaultFieldHelperText}
          />
        )}
      />
    ),
    cpf: (
      <CustomFormInputMask
        name="default_value"
        label={t('Valor inicial')}
        mask={inputCpfMask}
        fullWidth
        helperText={defaultFieldHelperText}
      />
    ),
    cnpj: (
      <CustomFormInputMask
        name="default_value"
        mask={inputCnpjMask}
        label={t('Valor inicial')}
        helperText={defaultFieldHelperText}
        fullWidth
      />
    ),
    select: (
      <CustomSelect
        name="default_value"
        label={t('Valor inicial')}
        sx={{ mt: 4 }}
        endAdornment={
          watch('default_value') && (
            <InputAdornment position="start" sx={{ mr: 2.5 }}>
              <IconButton
                size="small"
                onClick={() =>
                  setValue('default_value', '', { shouldValidate: true })
                }
              >
                <Clear fontSize="small" />
              </IconButton>
            </InputAdornment>
          )
        }
        fullWidth
      >
        {selectOptions.length === 0 && (
          <MenuItem sx={{ fontStyle: 'italic' }} disabled>
            {t('Nenhuma opção cadastrada')}
          </MenuItem>
        )}
        {selectOptions.map((option, i) => (
          <MenuItem key={i} value={option}>
            {option}
          </MenuItem>
        ))}
      </CustomSelect>
    ),
    integer: (
      <CustomTextField
        label={t('Valor inicial')}
        name="default_value"
        slotProps={integerOnlySlotProps}
        helperText={defaultFieldHelperText}
        sx={{ mt: 4 }}
        fullWidth
      />
    ),
    decimal: (
      <CustomTextField
        label={t('Valor inicial')}
        name="default_value"
        sx={{ mt: 4 }}
        slotProps={decimalOnlySlotProps}
        helperText={defaultFieldHelperText}
        fullWidth
      />
    ),
    phone: (
      <CustomFormPhoneInput
        name="default_value"
        label={t('Valor inicial')}
        fullWidth
        countries={withCustomBRPhoneCountry}
        helperText={defaultFieldHelperText}
      />
    ),
    email: (
      <CustomTextField
        label={t('Valor inicial')}
        name="default_value"
        helperText={defaultFieldHelperText}
        fullWidth
      />
    ),
  };

  useEffect(() => {
    if (currentTab && (!currentTab.groups || currentTab.groups.length === 0)) {
      setValue('group', 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTabId]);

  useEffect(() => {
    if (errors.type || errors.columns_count) {
      setShaking(true);
      const timer = setTimeout(() => {
        setShaking(false);
        clearErrors(['type', 'columns_count']);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [errors, clearErrors]);

  return (
    <Grid
      container
      columns={12}
      spacing={2}
      sx={{
        width: '100%',
        padding: '24px',
      }}
    >
      <Grid
        size={4}
        sx={{
          padding: '12px',
          ...(shaking &&
            errors.type && {
              animation: `${shake} 0.5s 6`,
              border: '1px solid #f44336',
              borderRadius: '24px',
            }),
        }}
      >
        <Typography color="primary" fontWeight="medium" variant="subtitle1">
          {t('Selecione o tipo de campo')}
        </Typography>
        <Box
          display="flex"
          flexDirection="column"
          gap={2}
          sx={{ marginTop: '16px' }}
        >
          {Object.entries(fieldOptionsMapping).map(([key, label]) => (
            <Button
              key={key}
              disabled={!!editField}
              variant={fieldType === key ? 'contained' : 'outlined'}
              fullWidth
              sx={{
                textTransform: 'none',
                '&.MuiButtonBase-root.MuiButton-root.Mui-disabled': {
                  color: fieldType === key ? '#FFFFFF' : '',
                  backgroundColor: fieldType === key ? 'primary.main' : '',
                },
                ...(editField && { cursor: 'default', pointerEvents: 'none' }),
              }}
              startIcon={<IconField type={key as DynamicFieldTypeEnum} />}
              onClick={() => {
                if (key === 'document') {
                  setValue('columns_count', 3);
                } else if (watch('')) {
                  setValue('description', '');
                }
                setValue('type', key);
                setValue('default_value', '');
                setValue('is_required', false);
                setValue('select_options_input', '');
                clearErrors();
              }}
            >
              {t(label)}
            </Button>
          ))}
        </Box>
      </Grid>
      <Grid size={8}>
        <Box display="flex" flexDirection="column" gap={4}>
          <Box sx={{ padding: '12px' }}>
            <Typography color="primary" fontWeight="medium" variant="subtitle1">
              {`${t('Configurações do campo')} ${fieldOptionsMapping[fieldType] || fieldType}`}
            </Typography>

            <CustomTextField
              label="Nome do campo"
              name="name"
              fullWidth
              required
            />

            <FormControlLabel
              sx={{ '& .MuiFormControlLabel-label': { fontSize: '12px' } }}
              control={
                <Checkbox
                  size="small"
                  checked={!!watch('is_required')}
                  onChange={(e) => setValue('is_required', e.target.checked)}
                />
              }
              label="Campo obrigatório"
            />

            {isDocumentField && (
              <CustomTextField
                label={t('Descrição do campo')}
                name="description"
                fullWidth
              />
            )}

            {fieldConfigMapping[fieldType] ||
              (!isDocumentField && (
                <CustomTextField
                  label={t('Valor inicial')}
                  name="default_value"
                  fullWidth
                  helperText={defaultFieldHelperText}
                  sx={{ '& .MuiFormHelperText-root': { fontSize: '12px' } }}
                />
              ))}

            {fieldType === DynamicFieldTypeEnum.Select && (
              <>
                <Box display="flex" gap={2} mt={4}>
                  <CustomTextField
                    label={t('Adicione uma opção')}
                    name="select_options_input"
                    fullWidth
                  />

                  <Button
                    variant="outlined"
                    onClick={handleAddSelectOption}
                    sx={{
                      textTransform: 'none',
                      color: 'text.secondary',
                      borderColor: '#e7e7e7',
                      '&:hover': { borderColor: '#030303ff' },
                    }}
                  >
                    {t('Adicionar')}
                  </Button>
                </Box>

                {selectOptions.length > 0 && (
                  <Box display="flex" flexWrap="wrap" gap={1} mt={1}>
                    {selectOptions.map((option, i) => (
                      <Box
                        key={i}
                        display="flex"
                        alignItems="center"
                        border="1px solid #ccc"
                        borderRadius="4px"
                        padding="4px 8px"
                      >
                        <Typography variant="body2">{option}</Typography>
                        <IconButton
                          size="small"
                          onClick={() => handleRemoveSelectOption(option)}
                        >
                          <Close fontSize="small" />
                        </IconButton>
                      </Box>
                    ))}
                  </Box>
                )}
              </>
            )}
          </Box>

          {!isDocumentField && (
            <Box
              sx={{
                ...(shaking &&
                  errors.columns_count && {
                    animation: `${shake} 0.5s 6`,
                    border: '1px solid #f44336',
                  }),
                padding: '12px',
                borderRadius: '8px',
              }}
            >
              <Typography
                color="primary"
                fontWeight="medium"
                variant="subtitle1"
              >
                {t('Qual a largura do campo? *')}
              </Typography>

              <Box display="flex" gap={2}>
                {columnsArray.map((column) => (
                  <ColumnField
                    key={`column-${column}`}
                    label={t('{{count}} coluna', { count: column })}
                    checked={watch('columns_count') === column}
                    onChange={() => setValue('columns_count', column)}
                  />
                ))}
              </Box>
            </Box>
          )}
          <Box
            sx={{ padding: '12px', borderRadius: '8px' }}
            display="flex"
            justifyContent="space-between"
            gap={4}
          >
            <Box width="100%">
              <Typography
                color="primary"
                fontWeight="medium"
                variant="subtitle1"
              >
                {t('Qual aba pertence? *')}
              </Typography>
              <CustomSelect
                name="tab"
                label={t('Selecione')}
                required
                fullWidth
                sx={{ '.MuiSelect-select': { maxWidth: '240px' } }}
              >
                {listTab.map((tab) => (
                  <MenuItem key={tab.value} value={tab.value}>
                    {tab.label}
                  </MenuItem>
                ))}
              </CustomSelect>
            </Box>
            <Box width="100%">
              <Typography
                color="primary"
                fontWeight="medium"
                variant="subtitle1"
              >
                {t('Qual agrupador pertence?')}
              </Typography>
              <CustomSelect
                name="group"
                label={t('Selecione')}
                disabled={!currentTab}
                fullWidth
                sx={{
                  '.MuiSelect-select': {
                    maxWidth: '240px',
                  },
                }}
              >
                {groupOptions.map((group) => (
                  <MenuItem key={group.value} value={group.value}>
                    {group.label}
                  </MenuItem>
                ))}
              </CustomSelect>
            </Box>
          </Box>
        </Box>
        <Box
          display="flex"
          justifyContent="flex-end"
          mt={4}
          gap={2}
          sx={{ padding: '6px' }}
        >
          <Button
            variant="contained"
            fullWidth
            type="submit"
            loading={isSubmitting}
            sx={{
              textTransform: 'none',
              maxWidth: { xs: '100%', md: '190px' },
            }}
          >
            {t('Salvar')}
          </Button>
        </Box>
      </Grid>
    </Grid>
  );
};

interface IColumnField {
  onChange: () => void;
  checked?: boolean;
  label: string;
}

function ColumnField({ onChange, checked, label }: IColumnField) {
  return (
    <Box sx={{ width: '100%', cursor: 'pointer' }} onClick={onChange}>
      <FormControlLabel
        sx={{
          '& .MuiFormControlLabel-label': { fontSize: '12px' },
          width: '100%',
          justifyContent: 'space-between',
          marginLeft: '6px',
        }}
        control={<Checkbox size="small" checked={checked} />}
        label={label}
        labelPlacement="start"
      />

      <Box
        component="span"
        sx={{
          border: '1px dashed #ccc',
          display: 'inline-block',
          width: '100%',
          height: '39px',
          borderRadius: '4px',
        }}
      />
    </Box>
  );
}

function IconField({ type }: { type: DynamicFieldTypeEnum }) {
  switch (type) {
    case DynamicFieldTypeEnum.Text:
      return <TextFields />;
    case DynamicFieldTypeEnum.Date:
    case DynamicFieldTypeEnum.Datetime:
      return <DateRangeOutlined />;
    case DynamicFieldTypeEnum.Time:
      return <AccessTime />;
    case DynamicFieldTypeEnum.Checkbox:
      return <CheckBoxOutlined />;
    case DynamicFieldTypeEnum.Currency:
      return <MonetizationOnOutlined />;
    case DynamicFieldTypeEnum.CPF:
      return <PermIdentityOutlined />;
    case DynamicFieldTypeEnum.CNPJ:
      return <DocumentScannerOutlined />;
    case DynamicFieldTypeEnum.Select:
      return <FormatLineSpacingOutlined />;
    case DynamicFieldTypeEnum.Phone:
      return <PhoneOutlined />;
    case DynamicFieldTypeEnum.Email:
      return <EmailOutlined />;
    case DynamicFieldTypeEnum.Document:
      return <DocumentScannerOutlined />;
    case DynamicFieldTypeEnum.Boolean:
    case DynamicFieldTypeEnum.Integer:
    case DynamicFieldTypeEnum.Decimal:
      return null;
    default:
      return null;
  }
}
