import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import axios from 'axios';
import MaintenanceTechScreen from '../../screens/MaintenanceTechScreen';

const mockedAxios = axios as jest.Mocked<typeof axios>;

const user = { id: 5, role: 'MAINTENANCE_TECH', shiftId: 1, departementId: 10 };

const defaultRoute = {
  params: { user, token: 'maint-token' },
};

const createNav = () => ({
  navigate: jest.fn(),
  replace: jest.fn(),
});

const newAlerts = [
  {
    id: 1,
    description: 'Motor overheating',
    statut: 'NEW',
    createdAt: new Date(Date.now() - 5 * 60000).toISOString(),
    machine: { nom: 'CNC-01' },
  },
  {
    id: 2,
    description: 'Hydraulic leak',
    statut: 'NEW',
    createdAt: new Date(Date.now() - 120 * 60000).toISOString(),
    machine: { nom: 'PRESS-02' },
  },
];

const acceptedAlerts = [
  {
    id: 3,
    description: 'Belt worn out',
    statut: 'ACCEPTED',
    accepteurId: 5,
    machine: { nom: 'WELD-03' },
    createdAt: new Date().toISOString(),
  },
];

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  jest.spyOn(Alert, 'alert');
});

function mockFetchAlerts() {
  mockedAxios.get
    .mockResolvedValueOnce({ data: newAlerts })
    .mockResolvedValueOnce({ data: acceptedAlerts });
}

describe('MaintenanceTechScreen', () => {
  it('renders alert list after loading', async () => {
    mockFetchAlerts();

    const { getByText, queryByText } = render(
      <MaintenanceTechScreen route={defaultRoute} navigation={createNav()} />,
    );

    // Loading state
    expect(getByText('Loading alerts...')).toBeTruthy();

    await waitFor(() => {
      expect(getByText('Motor overheating')).toBeTruthy();
      expect(getByText('Hydraulic leak')).toBeTruthy();
    });

    // Stats cards
    expect(getByText('2')).toBeTruthy(); // new alerts count
    expect(getByText('1')).toBeTruthy(); // my tasks count
  });

  it('displays machine names in alert cards', async () => {
    mockFetchAlerts();

    const { getByText } = render(
      <MaintenanceTechScreen route={defaultRoute} navigation={createNav()} />,
    );

    await waitFor(() => {
      expect(getByText('CNC-01')).toBeTruthy();
      expect(getByText('PRESS-02')).toBeTruthy();
    });
  });

  it('handles accept action and navigates to AlertDetail', async () => {
    mockFetchAlerts();
    const acceptedAlert = { ...newAlerts[0], statut: 'ACCEPTED', accepteurId: 5 };
    mockedAxios.post.mockResolvedValueOnce({ data: acceptedAlert });

    const nav = createNav();
    const { getAllByText } = render(
      <MaintenanceTechScreen route={defaultRoute} navigation={nav} />,
    );

    await waitFor(() => getAllByText(/accept$/i));

    // Press accept on a card
    const acceptButtons = getAllByText(/^Accept$/i);
    fireEvent.press(acceptButtons[0]);

    await waitFor(() => {
      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.stringContaining('/alerts/1/accept'),
        {},
        expect.objectContaining({
          headers: { Authorization: 'Bearer maint-token' },
        }),
      );
      expect(nav.navigate).toHaveBeenCalledWith('AlertDetail', {
        alerte: acceptedAlert,
        token: 'maint-token',
        user,
      });
    });
  });

  it('shows error when accept fails', async () => {
    mockFetchAlerts();
    mockedAxios.post.mockRejectedValueOnce({
      response: { data: { message: 'Already accepted' } },
    });

    const { getAllByText } = render(
      <MaintenanceTechScreen route={defaultRoute} navigation={createNav()} />,
    );

    await waitFor(() => getAllByText(/^Accept$/i));
    fireEvent.press(getAllByText(/^Accept$/i)[0]);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Error', 'Already accepted');
    });
  });

  it('shows empty state when no alerts', async () => {
    mockedAxios.get
      .mockResolvedValueOnce({ data: [] })
      .mockResolvedValueOnce({ data: [] });

    const { getByText } = render(
      <MaintenanceTechScreen route={defaultRoute} navigation={createNav()} />,
    );

    await waitFor(() => {
      expect(getByText('No new alerts')).toBeTruthy();
    });
  });

  it('navigates to Login on logout', async () => {
    mockFetchAlerts();
    const nav = createNav();

    const { getByText } = render(
      <MaintenanceTechScreen route={defaultRoute} navigation={nav} />,
    );

    await waitFor(() => getByText('Motor overheating'));
    fireEvent.press(getByText('⎋'));
    expect(nav.replace).toHaveBeenCalledWith('Login');
  });

  it('shows error when fetching alerts fails', async () => {
    mockedAxios.get.mockRejectedValueOnce(new Error('Network error'));

    const { queryByText } = render(
      <MaintenanceTechScreen route={defaultRoute} navigation={createNav()} />,
    );

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Error', 'Cannot load alerts');
    });
  });
});
