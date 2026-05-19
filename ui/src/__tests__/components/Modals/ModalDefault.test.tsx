import ModalDefault from '@/components/Modals/ModalDefault';
import { render, screen, fireEvent } from '@/utils/testUtils';

function makeSut(props?: Partial<React.ComponentProps<typeof ModalDefault>>) {
  const onClose = jest.fn();
  const onPrimaryClick = jest.fn();
  const onSecondaryClick = jest.fn();

  render(
    <ModalDefault
      isOpen
      onClose={onClose}
      title="My title"
      subtitle="My subtitle"
      primaryTextButton="Primary"
      secondaryTextButton="Secondary"
      primaryButtonProps={{ onClick: onPrimaryClick }}
      secondaryButtonProps={{ onClick: onSecondaryClick }}
      {...props}
    >
      <div>Body</div>
    </ModalDefault>,
  );

  return { onClose, onPrimaryClick, onSecondaryClick };
}

describe('<ModalDefault />', () => {
  beforeEach(() => jest.clearAllMocks());

  it('renders title, subtitle and children when open', () => {
    makeSut();

    expect(screen.getByText('My title')).toBeInTheDocument();
    expect(screen.getByText('My subtitle')).toBeInTheDocument();
    expect(screen.getByText('Body')).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', () => {
    const { onClose } = makeSut();

    fireEvent.click(screen.getByLabelText('button-close-modal'));
    expect(onClose).toHaveBeenCalled();
  });

  it('calls primary/secondary button handlers', () => {
    const { onPrimaryClick, onSecondaryClick } = makeSut();

    fireEvent.click(screen.getByRole('button', { name: 'Primary' }));
    fireEvent.click(screen.getByRole('button', { name: 'Secondary' }));

    expect(onPrimaryClick).toHaveBeenCalled();
    expect(onSecondaryClick).toHaveBeenCalled();
  });
});
