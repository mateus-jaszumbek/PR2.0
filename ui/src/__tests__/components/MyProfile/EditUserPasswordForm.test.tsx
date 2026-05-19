import EditUserPasswordForm from '@/components/MyProfile/EditUserPasswordForm';
import { fireEvent, Matcher, render, screen } from '@/utils/testUtils';
import mockApi from '@/utils/testUtils/__mocks__/mockApi';

const makeSut = () => {
  render(<EditUserPasswordForm />);
};

describe('<EditUserPasswordForm />', () => {
  it('should render form with correct inputs', () => {
    makeSut();

    expect(getInputByLabel(/^senha atual$/i)).toBeInTheDocument();
    expect(getInputByLabel(/^nova senha$/i)).toBeInTheDocument();
    expect(getInputByLabel(/^repetir nova senha$/i)).toBeInTheDocument();
  });

  it('should render helper text errors correctly', async () => {
    makeSut();

    fireEvent.click(screen.getByRole('button', { name: /salvar/i }));

    expect(
      await screen.findByText(/^a senha atual é obrigatória$/i),
    ).toBeInTheDocument();
    expect(
      await screen.findByText(/^a nova senha é obrigatória$/i),
    ).toBeInTheDocument();
  });

  it('should render repeat password helper text when passwords dont match', async () => {
    makeSut();

    fireEvent.change(getInputByLabel(/^nova senha$/i), {
      target: { value: 'Abc@1234' },
    });
    fireEvent.change(getInputByLabel(/^repetir nova senha$/i), {
      target: { value: 'Abc@12345' },
    });
    fireEvent.click(screen.getByRole('button', { name: /salvar/i }));

    expect(
      await screen.findByText(/^as senhas não coincidem!$/i),
    ).toBeInTheDocument();
  });

  it('should render toast error when api throws', async () => {
    mockApi().post.mockRejectedValue({ message: 'Error message by api!' });
    makeSut();

    fireEvent.change(getInputByLabel(/^senha atual$/i), {
      target: { value: 'Abc@1234' },
    });
    fireEvent.change(getInputByLabel(/^nova senha$/i), {
      target: { value: 'Abc@12345' },
    });
    fireEvent.change(getInputByLabel(/^repetir nova senha$/i), {
      target: { value: 'Abc@12345' },
    });
    fireEvent.click(screen.getByRole('button', { name: /salvar/i }));

    expect(
      await screen.findByText(/error message by api!/i),
    ).toBeInTheDocument();
  });

  it('Should render toast success when api call is successful', async () => {
    mockApi().post.mockResolvedValue({});
    makeSut();

    fireEvent.change(getInputByLabel(/^senha atual$/i), {
      target: { value: 'Abc@1234' },
    });
    fireEvent.change(getInputByLabel(/^nova senha$/i), {
      target: { value: 'Abc@12345' },
    });
    fireEvent.change(getInputByLabel(/^repetir nova senha$/i), {
      target: { value: 'Abc@12345' },
    });
    fireEvent.click(screen.getByRole('button', { name: /salvar/i }));

    expect(
      await screen.findByText(/senha alterada com sucesso!/i),
    ).toBeInTheDocument();
  });
});

function getInputByLabel(label: Matcher) {
  return screen.getByLabelText(label) as HTMLInputElement;
}
