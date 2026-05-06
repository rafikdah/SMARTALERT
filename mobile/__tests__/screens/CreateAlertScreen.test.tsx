import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import axios from 'axios';
import CreateAlertScreen from '../../screens/CreateAlertScreen';

const mockedAxios = axios as jest.Mocked<typeof axios>;

const defaultRoute = {
  params: {
    user: { id: 1, role: 'OPERATOR', departementId: 10 },
    token: 'test-token',
  },
};

const createNav = () => ({
  navigate: jest.fn(),
  replace: jest.fn(),
});

const machines = [
  { id: 1, nom: 'CNC-01', etat: 'RUNNING', departementId: 10 },
  { id: 2, nom: 'PRESS-02', etat: 'STOPPED', departementId: 10 },
  { id: 3, nom: 'WELD-03', etat: 'RUNNING', departementId: 20 },
];

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert');
});

describe('CreateAlertScreen', () => {
  it('loads and displays machines filtered by department', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: machines });

    const { getByText, queryByText } = render(
      <CreateAlertScreen route={defaultRoute} navigation={createNav()} />,
    );

    await waitFor(() => {
      // Department 10 machines should load (we need to open dropdown)
      expect(mockedAxios.get).toHaveBeenCalledWith(
        expect.stringContaining('/machines'),
        expect.objectContaining({
          headers: { Authorization: 'Bearer test-token' },
        }),
      );
    });

    // Open dropdown
    fireEvent.press(getByText('Select machine'));

    await waitFor(() => {
      expect(getByText('CNC-01')).toBeTruthy();
      expect(getByText('PRESS-02')).toBeTruthy();
      // WELD-03 is dept 20 → filtered out
      expect(queryByText('WELD-03')).toBeNull();
    });
  });

  it('disables send button when no machine selected', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: machines });

    const { getByText } = render(
      <CreateAlertScreen route={defaultRoute} navigation={createNav()} />,
    );

    await waitFor(() => expect(mockedAxios.get).toHaveBeenCalled());

    // Button should be disabled when no machine is selected
    const sendButton = getByText(/send alert/i).parent;
    fireEvent.press(getByText(/send alert/i));
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('disables send button when description is empty', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: machines });

    const { getByText } = render(
      <CreateAlertScreen route={defaultRoute} navigation={createNav()} />,
    );

    // Wait for machines to load then open dropdown and select
    await waitFor(() => expect(mockedAxios.get).toHaveBeenCalled());
    fireEvent.press(getByText('Select machine'));
    await waitFor(() => getByText('CNC-01'));
    fireEvent.press(getByText('CNC-01'));

    // Button should still be disabled without description
    fireEvent.press(getByText(/send alert/i));
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it('submits alert successfully', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: machines });
    mockedAxios.post.mockResolvedValueOnce({ data: { id: 99 } });

    const { getByText, getByPlaceholderText } = render(
      <CreateAlertScreen route={defaultRoute} navigation={createNav()} />,
    );

    await waitFor(() => expect(mockedAxios.get).toHaveBeenCalled());

    // Select machine
    fireEvent.press(getByText('Select machine'));
    await waitFor(() => getByText('CNC-01'));
    fireEvent.press(getByText('CNC-01'));

    // Fill description
    fireEvent.changeText(
      getByPlaceholderText(/describe the problem/i),
      'Machine is leaking oil',
    );

    fireEvent.press(getByText(/send alert/i));

    await waitFor(() => {
      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.stringContaining('/alerts'),
        { machineId: 1, description: 'Machine is leaking oil' },
        expect.objectContaining({
          headers: { Authorization: 'Bearer test-token' },
        }),
      );
    });

    // Success alert shown
    expect(Alert.alert).toHaveBeenCalledWith(
      'Alert Sent!',
      'The maintenance team has been notified.',
      expect.any(Array),
    );
  });

  it('shows error on submission failure', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: machines });
    mockedAxios.post.mockRejectedValueOnce({
      response: { data: { message: 'Server error' } },
    });

    const { getByText, getByPlaceholderText } = render(
      <CreateAlertScreen route={defaultRoute} navigation={createNav()} />,
    );

    await waitFor(() => expect(mockedAxios.get).toHaveBeenCalled());

    fireEvent.press(getByText('Select machine'));
    await waitFor(() => getByText('CNC-01'));
    fireEvent.press(getByText('CNC-01'));
    fireEvent.changeText(
      getByPlaceholderText(/describe the problem/i),
      'Broken part',
    );
    fireEvent.press(getByText(/send alert/i));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Error', 'Server error');
    });
  });

  it('navigates to Login on logout press', async () => {
    mockedAxios.get.mockResolvedValueOnce({ data: [] });
    const nav = createNav();

    const { getByText } = render(
      <CreateAlertScreen route={defaultRoute} navigation={nav} />,
    );

    await waitFor(() => expect(mockedAxios.get).toHaveBeenCalled());
    fireEvent.press(getByText('⎋'));
    expect(nav.replace).toHaveBeenCalledWith('Login');
  });
});
