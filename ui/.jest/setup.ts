import '@testing-library/jest-dom';
import React from 'react';

jest.mock('@/services/api');

jest.mock('@/contexts/AuthContext', () => ({
  __esModule: true,
  ...jest.requireActual('@/contexts/AuthContext'),
}));

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    replace: jest.fn(),
  })),
  useSearchParams: jest.fn(() => ({
    get: jest.fn(),
    toString: jest.fn(() => ''),
  })),
  usePathname: jest.fn(() => '/'),
}));

jest.mock('next/image', () => ({
  __esModule: true,
  default: (props: any) => {
    const { src, alt, priority: _priority, fill: _fill, ...imgProps } = props;
    return React.createElement('img', {
      src: typeof src === 'string' ? src : 'mock-src',
      alt,
      ...imgProps,
    });
  },
}));
