'use client';

import React, {
  ChangeEvent,
  FocusEvent,
  InputHTMLAttributes,
  useState,
} from 'react';
import { useNumericFormat } from 'react-number-format';

const DecimalInputBase = (props: InputHTMLAttributes<HTMLInputElement>) => {
  const { value, onFocus, onChange, ...inputProps } = props;

  const { format } = useNumericFormat({
    decimalScale: 2,
    decimalSeparator: ',',
    thousandSeparator: '.',
    fixedDecimalScale: true,
  });

  const [formattedValue, setFormattedValue] = useState(
    format?.(String(Number(value))),
  );

  const setCursorAtEnd = (e: FocusEvent<HTMLInputElement>) => {
    setTimeout(() => {
      e.target.selectionStart = e.target.value.length;
      onFocus?.(e);
    }, 0);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    const formattedValue = Number(value.replace(/\D/gi, '')) / 100;

    if (formattedValue >= Number.MAX_SAFE_INTEGER) return;

    Object.assign(e, { target: { ...e.target, value: formattedValue } });
    setFormattedValue(format?.(String(formattedValue)));
    onChange?.(e);
  };

  return (
    <input
      {...inputProps}
      value={formattedValue}
      onChange={handleChange}
      onFocus={setCursorAtEnd}
      style={{ textAlign: 'end', ...inputProps.style }}
    />
  );
};

export default DecimalInputBase;
