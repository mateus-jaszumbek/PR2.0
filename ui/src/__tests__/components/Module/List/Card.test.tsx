import { ComponentProps } from 'react';

import { ModuleCard } from '@/components/Module/List/Card';
import { CustomerListItem, DynamicValue, Field } from '@/types/api/customers';
import { IModule, IModuleCustomer } from '@/types/api/module';
import { WorkflowGroup, WorkflowStage } from '@/types/api/workflowGroups';
import { render, Matcher, screen, fireEvent } from '@/utils/testUtils';
import {
  MOCK_CUSTOMER_DYNAMIC_VALUE,
  MOCK_CUSTOMER_LIST_ITEM,
} from '@/utils/testUtils/__mocks__/mockCustomer';
import {
  MOCK_WORKFLOW_GROUP,
  MOCK_WORKFLOW_STAGE,
} from '@/utils/testUtils/__mocks__/mockWorkflow';
import {
  MOCK_MODULE,
  MOCK_MODULE_CUSTOMER,
} from '@/utils/testUtils/__mocks__/module';

type ListCardProps = ComponentProps<typeof ModuleCard>;

type MakeSutProps = Partial<ListCardProps>;

const makeSut = (props: MakeSutProps = {}) => {
  const p: ListCardProps = { module: MOCK_MODULE, ...props };
  return render(<ModuleCard {...p} />);
};

describe('<ModuleCard />', () => {
  describe.each(['analysis', 'contracts'] as const)('with type %s', (type) => {
    it('should render correctly', () => {
      const currentModule = makeModule({
        number: '155',
        created_at: '2024-01-15T10:30:00Z',
        current_group: { position: 5, name: 'fake group', module: type },
        current_stage: {
          position: 3,
          name: 'fake stage',
          progress_percent: 75,
          module: type,
        },
        customers: [
          { name: 'John Doe', cpf: '12345678900' },
          { name: 'Jane Smith', cpf: '09876543211' },
          { name: 'Alice Johnson', cpf: '11122233344' },
        ],
      });

      makeSut({ moduleType: type, module: currentModule });

      expect(screen.getByText(/0000000155/i)).toBeInTheDocument();
      expect(screen.getByText(/75%/i)).toBeInTheDocument();

      expect(getRowContainer(/cliente/i)).toHaveTextContent(
        'ClienteJohn Doe+2',
      );
      expect(getRowContainer(/cpf/i)).toHaveTextContent('CPF123.456.789-00+2');
      expect(getRowContainer(/dt\. inclusão/i)).toHaveTextContent(
        'Dt. inclusão15/01/2024',
      );
      expect(getRowContainer(/grupo/i)).toHaveTextContent(
        'Grupo5 - fake group',
      );
      expect(getRowContainer(/etapa/i)).toHaveTextContent(
        'Etapa3 - fake stage',
      );
    });
  });

  describe('with type customer', () => {
    it('should render correctly', () => {
      const customer = makeCustomer({
        dynamic_values: [
          { field: { name: 'Nome completo' }, value: 'John Doe' },
          { field: { name: 'CPF' }, value: '11122233344' },
          { field: { name: 'E-mail' }, value: 'john.doe@example.com' },
          { field: { name: 'Celular' }, value: '5511991234533' },
        ],
      });

      makeSut({ moduleType: 'customer', module: customer });

      expect(screen.getByText(/john doe/i)).toBeInTheDocument();
      expect(screen.getByTestId('AssessmentOutlinedIcon')).toBeInTheDocument();
      expect(
        screen.getByTestId('DeleteForeverTwoToneIcon'),
      ).toBeInTheDocument();

      expect(getRowContainer(/cpf/i)).toHaveTextContent('CPF111.222.333-44');
      expect(getRowContainer(/e-mail/i)).toHaveTextContent(
        'E-mailjohn.doe@example.com',
      );
      expect(getRowContainer(/celular/i)).toHaveTextContent(
        'Celular(11) 99123-4533',
      );
    });
  });

  it('should render progress bar when moduleType is not customer', () => {
    makeSut({ moduleType: 'analysis' });
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('should NOT render progress bar when moduleType is customer', () => {
    makeSut({ moduleType: 'customer' });
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('should call onClickCard when card is clicked', () => {
    const currentModule = makeModule({ number: '1042' });
    const onClickCard = jest.fn();
    makeSut({ onClickCard, module: currentModule });

    fireEvent.click(screen.getByText(/0000001042/i));
    expect(onClickCard).toHaveBeenCalledTimes(1);
    expect(onClickCard).toHaveBeenCalledWith(currentModule);
  });

  it('should call onOpenAnalysis when analysis icon is clicked', () => {
    const onOpenAnalysis = jest.fn();
    const customer = makeCustomer();
    makeSut({ moduleType: 'customer', module: customer, onOpenAnalysis });

    const analysisButton = screen.getAllByRole('button')[0];
    fireEvent.click(analysisButton);

    expect(onOpenAnalysis).toHaveBeenCalledTimes(1);
    expect(onOpenAnalysis).toHaveBeenCalledWith(customer);
  });

  it('should call onOpenDelete when delete icon is clicked', () => {
    const onOpenDelete = jest.fn();
    const customer = makeCustomer();
    makeSut({ moduleType: 'customer', module: customer, onOpenDelete });

    const deleteButton = screen.getAllByRole('button')[1];
    fireEvent.click(deleteButton);

    expect(onOpenDelete).toHaveBeenCalledTimes(1);
    expect(onOpenDelete).toHaveBeenCalledWith(customer);
  });

  it('should stop propagation when clicking action buttons', () => {
    const onClickCard = jest.fn();
    const onOpenDelete = jest.fn();

    makeSut({ moduleType: 'customer', onClickCard, onOpenDelete });

    const deleteButton = screen.getAllByRole('button')[1];
    fireEvent.click(deleteButton);

    expect(onOpenDelete).toHaveBeenCalled();
    expect(onClickCard).not.toHaveBeenCalled();
  });
});

function getRowContainer(rowLabel: Matcher) {
  return screen.getByText(rowLabel).parentElement?.parentElement!;
}

type PartialModule = Partial<
  Omit<IModule, 'customers' | 'current_stage' | 'current_group'> & {
    customers: Array<Partial<IModuleCustomer>>;
    current_stage: Partial<WorkflowStage>;
    current_group: Partial<WorkflowGroup>;
  }
>;

function makeModule(module: PartialModule = {}): IModule {
  const customers = module.customers?.map((c, i) =>
    Object.assign({}, MOCK_MODULE_CUSTOMER, { id: i + 1, ...c }),
  ) ?? [MOCK_MODULE_CUSTOMER];

  const currentStage = Object.assign(
    {},
    MOCK_WORKFLOW_STAGE,
    module.current_stage,
  );

  const currentGroup = Object.assign(
    {},
    MOCK_WORKFLOW_GROUP,
    module.current_group,
  );

  return Object.assign({}, MOCK_MODULE, module, {
    current_stage: currentStage,
    current_group: currentGroup,
    customers,
  });
}

type PartialField = Partial<Field>;

type PartialCustomerItem = Partial<
  Omit<CustomerListItem, 'dynamic_values'> & {
    dynamic_values: Partial<
      Omit<DynamicValue, 'field'> & { field: PartialField }
    >[];
  }
>;

function makeCustomer(customer: PartialCustomerItem = {}): CustomerListItem {
  const dynamicValues = customer.dynamic_values?.map((value, i) =>
    Object.assign({}, MOCK_CUSTOMER_DYNAMIC_VALUE, { id: i + 1, ...value }),
  ) ?? [MOCK_CUSTOMER_DYNAMIC_VALUE];

  return Object.assign({}, MOCK_CUSTOMER_LIST_ITEM, customer, {
    dynamic_values: dynamicValues,
  });
}
