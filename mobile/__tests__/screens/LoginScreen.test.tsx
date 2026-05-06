import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import axios from 'axios';
import LoginScreen from '../../screens/LoginScreen';

const mockedAxios = axios as jest.Mocked<typeof axios>;

const createNav = () => ({
  navigate: jest.fn(),
  replace: jest.fn(),
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert');
});

describe('LoginScreen', () => {
  it('renders matricule and password inputs', () => {
    const { getByPlaceholderText, unmount } = render(
      <LoginScreen navigation={createNav()} />,
    );
    expect(getByPlaceholderText(/OP001/)).toBeTruthy();
    expect(getByPlaceholderText(/enter your password/i)).toBeTruthy();
    unmount();
  });

  it('shows error when fields are empty', () => {
    const { getByText } = render(
      <LoginScreen navigation={createNav()} />,
    );
    fireEvent.press(getByText(/^Login$/i));
    expect(Alert.alert).toHaveBeenCalledWith('Error', 'Please fill in all fields');
  });

  it('calls API and navigates OPERATOR to CreateAlert', async () => {
    const nav = createNav();
    const user = { id: 1, role: 'OPERATOR', nom: 'Op1' };
    mockedAxios.post.mockResolvedValueOnce({
      data: { user, access_token: 'tok123' },
    });
    mockedAxios.put.mockResolvedValueOnce({ data: {} });

    const { getByPlaceholderText, getByText } = render(
      <LoginScreen navigation={nav} />,
    );

    fireEvent.changeText(getByPlaceholderText(/OP001/), 'MAT001');
    fireEvent.changeText(getByPlaceholderText(/enter your password/i), 'pass');
    fireEvent.press(getByText(/^Login$/i));

    await waitFor(() => {
      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.stringContaining('/auth/login'),
        { matricule: 'MAT001', password: 'pass' },
      );
      expect(nav.navigate).toHaveBeenCalledWith('CreateAlert', {
        user,
        token: 'tok123',
      });
    });
  });

  it('navigates MAINTENANCE_TECH to MaintenanceTech', async () => {
    const nav = createNav();
    const user = { id: 2, role: 'MAINTENANCE_TECH' };
    mockedAxios.post.mockResolvedValueOnce({
      data: { user, access_token: 'tok' },
    });
    mockedAxios.put.mockResolvedValueOnce({ data: {} });

    const { getByPlaceholderText, getByText } = render(
      <LoginScreen navigation={nav} />,
    );
fireEvent.changeText(getByPlaceholderText(/OP001/), 'MAT002');
      fireEvent.changeText(getByPlaceholderText(/enter your password/i), 'pass');
      fireEvent.press(getByText(/^Login$/i));

    await waitFor(() => {
      expect(nav.navigate).toHaveBeenCalledWith('MaintenanceTech', {
        user,
        token: 'tok',
      });
    });
  });

  it('navigates PLANT_MANAGER to PlantManager', async () => {
    const nav = createNav();
    const user = { id: 3, role: 'PLANT_MANAGER' };
    mockedAxios.post.mockResolvedValueOnce({
      data: { user, access_token: 'tok' },
    });
    mockedAxios.put.mockResolvedValueOnce({ data: {} });

    const { getByPlaceholderText, getByText } = render(
      <LoginScreen navigation={nav} />,
    );
fireEvent.changeText(getByPlaceholderText(/OP001/), 'MAT003');
      fireEvent.changeText(getByPlaceholderText(/enter your password/i), 'pass');
      fireEvent.press(getByText(/^Login$/i));

    await waitFor(() => {
      expect(nav.navigate).toHaveBeenCalledWith('PlantManager', {
        user,
        token: 'tok',
      });
    });
  });

  it('shows alert on login failure', async () => {
    mockedAxios.post.mockRejectedValueOnce({
      response: { data: { message: 'Invalid credentials' } },
    });

    const { getByPlaceholderText, getByText } = render(
      <LoginScreen navigation={createNav()} />,
    );
    fireEvent.changeText(getByPlaceholderText(/OP001/), 'MAT999');
    fireEvent.changeText(getByPlaceholderText(/enter your password/i), 'wrong');
    fireEvent.press(getByText(/^Login$/i));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith('Login Failed', 'Invalid credentials');
    });
  });

  it('navigates each role to correct screen', async () => {
    const roleMap: Record<string, string> = {
      QUALITY_TECH: 'QualityTech',
      TEAM_LEADER: 'TeamLeader',
      MAINTENANCE_MANAGER: 'ManagerMaintenance',
      QUALITY_MANAGER: 'QualityManager',
      PRODUCTION_MANAGER: 'ProductionManager',
    };

    for (const [role, screen] of Object.entries(roleMap)) {
      jest.clearAllMocks();
      const nav = createNav();
      const user = { id: 10, role };
      mockedAxios.post.mockResolvedValueOnce({
        data: { user, access_token: 'tok' },
      });
      mockedAxios.put.mockResolvedValueOnce({ data: {} });

      const { getByPlaceholderText, getByText, unmount } = render(
        <LoginScreen navigation={nav} />,
      );
      fireEvent.changeText(getByPlaceholderText(/OP001/), 'M');
      fireEvent.changeText(getByPlaceholderText(/enter your password/i), 'P');
      fireEvent.press(getByText(/^Login$/i));

      await waitFor(() => {
        expect(nav.navigate).toHaveBeenCalledWith(screen, { user, token: 'tok' });
      });
      unmount();
    }
  });
});
