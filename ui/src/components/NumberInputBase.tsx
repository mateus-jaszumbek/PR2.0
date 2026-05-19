import React from 'react';
import { NumericFormat, NumberFormatValues } from 'react-number-format';

const NumberInputBase = (
  props: React.InputHTMLAttributes<HTMLInputElement>,
) => {
  const { value, onChange, onFocus, style, defaultValue, ...inputProps } =
    props;

  const processedDefaultValue = Array.isArray(defaultValue)
    ? defaultValue.join('')
    : defaultValue;

  return (
    <NumericFormat
      {...inputProps}
      type="text"
      value={value as string | number | undefined}
      defaultValue={processedDefaultValue as string | number | null | undefined}
      thousandSeparator="."
      decimalSeparator=","
      decimalScale={0}
      allowLeadingZeros={false}
      valueIsNumericString
      inputMode="numeric"
      onValueChange={(values: NumberFormatValues) => {
        onChange?.({
          target: { value: values.value },
        } as React.ChangeEvent<HTMLInputElement>);
      }}
      onFocus={(e) => {
        setTimeout(() => {
          e.target.selectionStart = e.target.value.length;
        }, 0);
        onFocus?.(e);
      }}
      style={{ textAlign: 'end', ...style }}
    />
  );
};

export default NumberInputBase;
