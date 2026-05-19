import { ComponentProps } from 'react';

import DynamicField from '@/components/Dynamics/DynamicField';
import { UseAuthReturn } from '@/contexts/AuthContext';
import {
  DynamicFieldOption,
  DynamicFieldTypeEnum,
} from '@/types/api/dynamicFieldTabs';
import { fireEvent, render, screen } from '@/utils/testUtils';
import { MOCK_DYNAMIC_FIELD } from '@/utils/testUtils/__mocks__/dynamicField';
import { mockUseAuth } from '@/utils/testUtils/__mocks__/mockUseAuth';
import { MOCK_USERS } from '@/utils/testUtils/__mocks__/mockUser';

type Props = ComponentProps<typeof DynamicField>;
type MakeSutProps = Partial<
  Omit<Props, 'dynamicField'> & { dynamicField: Partial<DynamicFieldOption> }
>;

function makeSut(props: MakeSutProps = {}) {
  const dynamicField = { ...MOCK_DYNAMIC_FIELD, ...props.dynamicField };
  return render(<DynamicField {...props} dynamicField={dynamicField} />);
}

const ptBRUser = {
  user: { ...MOCK_USERS[0], language_preference: 'pt-br' },
} as UseAuthReturn;

describe('<DynamicField />', () => {
  beforeEach(() => mockUseAuth.mockReturnValue(ptBRUser));
  beforeAll(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2025-01-01T12:00:00-03:00'));
  });
  afterAll(() => jest.useRealTimers());

  describe('rendering by type', () => {
    it.each(getTypeTestCases())('render correctly for type: $type', (arg) => {
      makeSut({ dynamicField: { type: arg.type, name: 'Field name' } });

      if (arg.type === DynamicFieldTypeEnum.Select) {
        expect(screen.getByRole('combobox')).toBeInTheDocument();
      } else if (arg.type === DynamicFieldTypeEnum.Document) {
        expect(screen.queryByText(/field name/i)).toBeNull();
      } else {
        expect(screen.getByLabelText(/field name/i)).toBeInTheDocument();
      }
    });
  });

  // Types boolean / checkbox
  describe.each([DynamicFieldTypeEnum.Checkbox, DynamicFieldTypeEnum.Boolean])(
    '%s type',
    (type) => {
      const field = { type, name: 'field' };

      const toggleCases = [
        { initial: 'true', expected: 'false' },
        { initial: 'false', expected: 'true' },
      ];

      it.each(toggleCases)('sets correct initial checked = $initial', (arg) => {
        makeSut({ dynamicField: field, value: arg.initial });

        const checkbox = screen.getByRole('checkbox', { name: /field/i });

        if (arg.initial === 'true') {
          expect(checkbox).toBeChecked();
        } else {
          expect(checkbox).not.toBeChecked();
        }
      });

      it.each(toggleCases)(
        'calls onChange correctly: $initial → $expected',
        (args) => {
          const onChange = jest.fn();

          makeSut({ dynamicField: field, value: args.initial, onChange });

          fireEvent.click(screen.getByRole('checkbox', { name: /field/i }));

          expect(onChange).toHaveBeenCalledTimes(1);
          expect(onChange).toHaveBeenCalledWith(args.expected);
        },
      );
    },
  );

  // Input based fields (text, cpf, cnpj, phone, int...)
  describe.each(getInputBasedTestCases())('$type type', ({ type, args }) => {
    const field = { type, name: 'Input field' };

    it('renders initial value correctly', () => {
      makeSut({ dynamicField: field, value: args.initial });

      const displayed = args.formattedInitial ?? String(args.initial);

      expect(screen.getByLabelText(/input field/i)).toHaveDisplayValue(
        displayed,
      );
    });

    it('calls onChange with correct value', () => {
      const onChange = jest.fn();
      makeSut({ dynamicField: field, value: args.initial, onChange });

      fireEvent.change(screen.getByLabelText(/input field/i), {
        target: { value: args.input },
      });

      expect(onChange).toHaveBeenCalledWith(args.expected);
    });
  });

  describe('select type', () => {
    const dynamicField = {
      name: 'Select',
      type: DynamicFieldTypeEnum.Select,
      select_options: ['first', 'second', 'third'],
    };

    it('renders initial value', () => {
      makeSut({ dynamicField, value: 'third' });
      expect(screen.getByRole('combobox')).toHaveTextContent('third');
    });

    it('calls onChange when selecting another option', async () => {
      const onChange = jest.fn();
      makeSut({ dynamicField, value: 'third', onChange });

      const select = screen.getByRole('combobox');
      fireEvent.mouseDown(select);
      fireEvent.click(await screen.findByRole('option', { name: /second/i }));

      expect(onChange).toHaveBeenCalledWith('second');
    });
  });
});

function getTypeTestCases() {
  return Object.values(DynamicFieldTypeEnum).map((type) => ({ type }));
}

function getInputBasedTestCases() {
  return [
    {
      type: DynamicFieldTypeEnum.Text,
      args: { initial: 'Initial', input: 'other', expected: 'other' },
    },
    {
      type: DynamicFieldTypeEnum.Integer,
      args: { initial: 104, input: '254', expected: '254' },
    },
    {
      type: DynamicFieldTypeEnum.Currency,
      args: {
        initial: 150650000,
        formattedInitial: '150,65',
        input: '4410',
        expected: 44100000,
      },
    },
    {
      type: DynamicFieldTypeEnum.CPF,
      args: {
        initial: '11111111111',
        formattedInitial: '111.111.111-11',
        input: '222222222222',
        expected: '222222222222',
      },
    },
    {
      type: DynamicFieldTypeEnum.CNPJ,
      args: {
        initial: '11111111000111',
        formattedInitial: '11.111.111/0001-11',
        input: '22222222000122',
        expected: '22222222000122',
      },
    },
    {
      type: DynamicFieldTypeEnum.Phone,
      args: {
        initial: '+5599999999999',
        formattedInitial: '(99) 99999-9999',
        input: '11912345678',
        expected: '+5511912345678',
      },
    },
    {
      type: DynamicFieldTypeEnum.Decimal,
      args: {
        initial: 14.4,
        formattedInitial: '14,40',
        input: '3334',
        expected: 33.34,
      },
    },
    {
      type: DynamicFieldTypeEnum.Email,
      args: {
        initial: 'some@mail.com',
        input: 'other@mail.com',
        expected: 'other@mail.com',
      },
    },
    {
      type: DynamicFieldTypeEnum.Date,
      args: {
        initial: '2021-01-02T00:00:00.000Z',
        formattedInitial: '02/01/2021',
        input: '30/03/2021',
        expected: '2021-03-30',
      },
    },
    {
      type: DynamicFieldTypeEnum.Datetime,
      args: {
        initial: '2025-12-05T18:49:00.000Z',
        formattedInitial: '05/12/2025 15:49',
        input: '30/03/2021 12:30',
        expected: '2021-03-30T15:30:00.000Z',
      },
    },
    {
      type: DynamicFieldTypeEnum.Time,
      args: {
        initial: '12:25:00',
        formattedInitial: '12:25',
        input: '18:30',
        expected: '18:30:00',
      },
    },
  ];
}
