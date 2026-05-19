'use client';
import React, { InputHTMLAttributes, useEffect, useState } from 'react';
import { useNumericFormat } from 'react-number-format';

const ceilDecimal = (value: number) => {
  return Math.round((value + Number.EPSILON) * 100) / 100;
};

const MicroInputBase = (props: InputHTMLAttributes<HTMLInputElement>) => {
  const { onFocus, value, onChange, style, ...inputProps } = props;
  const options = {
    allowLeadingZeros: false,
    valueIsNumericString: true,
    fixedDecimalScale: true,
    thousandSeparator: '.',
    decimalSeparator: ',',
    decimalScale: 2,
  };
  const { format } = useNumericFormat(options);

  const _format = (value: string) => {
    return format?.(String(ceilDecimal(Number(value) / 1000000)) || '');
  };

  const [numericValue, setNumericValue] = useState(Number(value) || 0);
  const [formattedValue, setFormattedValue] = useState(() =>
    _format(value as string),
  );

  const setCursorAtEnd = (e: React.FocusEvent<HTMLInputElement>) => {
    setTimeout(() => {
      e.target.selectionStart = e.target.value.length;
    }, 0);
    onFocus?.(e);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    const formattedMicroValue = Number(value.replace(/\D/gi, '')) * 10000;

    setNumericValue(formattedMicroValue);
    Object.assign(e, { target: { ...e.target, value: formattedMicroValue } });
    onChange?.(e);
  };

  useEffect(() => {
    setFormattedValue(_format(numericValue.toString()) || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numericValue]);

  useEffect(() => {
    if (Number(value) !== numericValue) setNumericValue(Number(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <input
      {...inputProps}
      value={formattedValue}
      onChange={handleChange}
      onFocus={setCursorAtEnd}
      style={{ textAlign: 'end', ...style }}
    />
  );
};

export default MicroInputBase;
