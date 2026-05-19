import { useAuth } from '@/contexts/AuthContext';
import { Toast } from '@/lib/Toast';
import { renderHook, waitFor } from '@/utils/testUtils';
import mockApi from '@/utils/testUtils/__mocks__/mockApi';

jest.mock('@/lib/Toast');

describe('useAuth', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });
  it('should initial user must be null when does not have token', () => {
    const { result } = renderHook(useAuth);

    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBeFalsy();
  });

  it('should call api get user when has token', async () => {
    const mockSpy = jest
      .spyOn(document, 'cookie', 'get')
      .mockReturnValue('portalderepasse.token=valid_token');
    const mockUser = { name: 'John Doe' };

    mockApi().get.mockResolvedValue({ data: mockUser });

    const { result } = await waitFor(() => renderHook(useAuth));

    expect(mockApi().get).toHaveBeenCalledWith('/auth/users/me/');
    expect(mockApi().get).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(result.current.user).toEqual(mockUser);
    });
    mockSpy.mockRestore();
  });

  it('should update user correctly when call updatedUser', async () => {
    jest
      .spyOn(document, 'cookie', 'get')
      .mockReturnValue('portalderepasse.token=valid_token');
    const mockUser = { name: 'John Doe' };
    mockApi().get.mockResolvedValue({ data: mockUser });

    const { result } = await waitFor(() => renderHook(useAuth));
    await waitFor(() =>
      result.current.updateUser({ email: 'johndoe@mail.com' }),
    );

    expect(result.current.user).toEqual({
      name: 'John Doe',
      email: 'johndoe@mail.com',
    });
  });

  it('should call api post correctly when call signIn', async () => {
    const setCookiesSpy = jest.spyOn(document, 'cookie', 'set');
    jest.spyOn(document, 'cookie', 'get').mockReturnValue('');

    mockApi().post.mockResolvedValue({
      data: { access: 'mock-access', refresh: 'mock-refresh' },
    });
    mockApi().get.mockResolvedValue({ data: { name: 'John Doe' } });
    const { result } = await waitFor(() => renderHook(useAuth));

    await waitFor(() =>
      result.current.signIn({
        email: 'johndoe@mail.com',
        password: 'johndoe123',
      }),
    );

    expect(mockApi().post).toHaveBeenCalledTimes(1);
    expect(mockApi().post).toHaveBeenCalledWith('/auth/jwt/create', {
      email: 'johndoe@mail.com',
      password: 'johndoe123',
    });

    expect(setCookiesSpy).toHaveBeenCalledTimes(2);
    expect(setCookiesSpy).toHaveBeenCalledWith(
      'portalderepasse.token=mock-access; Max-Age=86400; Path=/',
    );
    expect(setCookiesSpy).toHaveBeenCalledWith(
      'portalderepasse.refresh=mock-refresh; Max-Age=604800; Path=/',
    );
    expect(mockApi().get).toHaveBeenCalledTimes(1);
    expect(mockApi().get).toHaveBeenCalledWith('/auth/users/me/');
    expect(result.current.user).toEqual({ name: 'John Doe' });
    setCookiesSpy.mockRestore();
  });

  it('should render toast error when api throws error in signIn', async () => {
    const { result } = await waitFor(() => renderHook(useAuth));
    mockApi().post.mockRejectedValue({ message: 'Custom error message' });

    await waitFor(() => {
      result.current.signIn({ email: '', password: '' });
    });

    expect(mockApi().post).toHaveBeenCalledTimes(1);
    expect(Toast).toHaveBeenCalledWith('error', 'Custom error message');
  });

  it('should call signOut function correctly', async () => {
    const setCookiesSpy = jest.spyOn(document, 'cookie', 'set');
    jest
      .spyOn(document, 'cookie', 'get')
      .mockReturnValue('portalderepasse.token=valid_token');

    const { result } = await waitFor(() => renderHook(useAuth));

    await waitFor(() => {
      result.current.signOut();
    });

    expect(setCookiesSpy).toHaveBeenCalledTimes(2);
    expect(setCookiesSpy).toHaveBeenCalledWith(
      'portalderepasse.token=; Max-Age=-1; Path=/',
    );
    expect(setCookiesSpy).toHaveBeenCalledWith(
      'portalderepasse.refresh=; Max-Age=-1; Path=/',
    );
  });
});
