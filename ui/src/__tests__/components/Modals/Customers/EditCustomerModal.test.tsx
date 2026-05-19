import EditCustomerModal from '@/components/Modals/Customers/EditCustomerModal';
import { render, screen, fireEvent } from '@/utils/testUtils';

type CustomerFormProps = {
  onSuccess: (c: any) => void;
  customerId?: string;
  fixedButton?: boolean;
};

jest.mock('@/components/Customers/CustomerForm', () => ({
  __esModule: true,
  default: (props: CustomerFormProps) => (
    <div>
      <div>CustomerForm</div>
      <div>customerId-{props.customerId}</div>
      <button
        type="button"
        onClick={() =>
          props.onSuccess({ id: Number(props.customerId), name: 'Edited' })
        }
      >
        trigger-success
      </button>
    </div>
  ),
}));

function makeSut(
  props?: Partial<React.ComponentProps<typeof EditCustomerModal>>,
) {
  const onClose = jest.fn();
  const onEditSuccess = jest.fn();

  const utils = render(
    <EditCustomerModal
      open
      onClose={onClose}
      customerId={10}
      customerName="Customer Name"
      onEditSuccess={onEditSuccess}
      {...props}
    />,
  );

  return { ...utils, onClose, onEditSuccess };
}

describe('<EditCustomerModal />', () => {
  beforeEach(() => jest.clearAllMocks());

  it('renders customer name and CustomerForm', () => {
    makeSut();

    expect(screen.getByText('Customer Name')).toBeInTheDocument();
    expect(screen.getByText('CustomerForm')).toBeInTheDocument();
    expect(screen.getByText('customerId-10')).toBeInTheDocument();
  });

  it('calls onEditSuccess when CustomerForm succeeds', () => {
    const { onEditSuccess } = makeSut();

    fireEvent.click(screen.getByRole('button', { name: 'trigger-success' }));
    expect(onEditSuccess).toHaveBeenCalledWith(
      expect.objectContaining({ id: 10 }),
    );
  });

  it('calls onClose when close icon button is clicked', () => {
    const { onClose } = makeSut();

    const closeButton = screen.getByLabelText('close');
    fireEvent.click(closeButton);
    expect(onClose).toHaveBeenCalled();
  });
});
