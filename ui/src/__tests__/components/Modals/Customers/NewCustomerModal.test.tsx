import NewCustomerModal from '@/components/Modals/Customers/NewCustomerModal';
import { render, screen, fireEvent } from '@/utils/testUtils';

type CustomerFormProps = {
  onSuccess: (c: any) => void;
  initialFormData?: any;
  fixedButton?: boolean;
};

jest.mock('@/components/Customers/CustomerForm', () => ({
  __esModule: true,
  default: (props: CustomerFormProps) => (
    <div>
      <div>CustomerForm</div>
      <button
        type="button"
        onClick={() => props.onSuccess({ id: 1, name: 'Customer' })}
      >
        trigger-success
      </button>
    </div>
  ),
}));

function makeSut(
  props?: Partial<React.ComponentProps<typeof NewCustomerModal>>,
) {
  const onClose = jest.fn();
  const onCreateSuccess = jest.fn();

  const utils = render(
    <NewCustomerModal
      open
      onClose={onClose}
      onCreateSuccess={onCreateSuccess}
      initialDynamicFields={{ 1: 'x' }}
      {...props}
    />,
  );

  return { ...utils, onClose, onCreateSuccess };
}

describe('<NewCustomerModal />', () => {
  beforeEach(() => jest.clearAllMocks());

  it('renders title and CustomerForm', () => {
    makeSut();

    expect(screen.getByText('Novo cliente')).toBeInTheDocument();
    expect(screen.getByText('CustomerForm')).toBeInTheDocument();
  });

  it('calls onCreateSuccess when CustomerForm succeeds', () => {
    const { onCreateSuccess } = makeSut();

    fireEvent.click(screen.getByRole('button', { name: 'trigger-success' }));
    expect(onCreateSuccess).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1 }),
    );
  });

  it('calls onClose when close icon button is clicked', () => {
    const { onClose } = makeSut();

    const closeButton = screen.getByLabelText('close');
    fireEvent.click(closeButton);
    expect(onClose).toHaveBeenCalled();
  });
});
