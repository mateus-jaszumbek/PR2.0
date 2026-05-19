jest.mock('@/contexts/DrawerContext', () => {
  const actual = jest.requireActual('@/contexts/DrawerContext');
  return {
    ...actual,
    useDrawerContext: jest.fn(),
  };
});

const { useDrawerContext } = require('@/contexts/DrawerContext');
export const mockUseDrawerContext = useDrawerContext as jest.Mock;
