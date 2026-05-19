import { api } from '@/services/api';

export const mockApi = () => jest.mocked(api);

export default mockApi;
