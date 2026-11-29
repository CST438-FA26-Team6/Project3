import React from 'react';
import { Platform } from 'react-native';
import {
  fireEvent,
  render,
  screen,
  userEvent,
  waitFor,
} from '@testing-library/react-native';

import LoginScreen from '../src/screens/LoginScreen';

const mockGitHubSignIn = jest.fn();
const mockGoogleWebSignIn = jest.fn();
const mockGoogleAndroidSignIn = jest.fn();
const mockPasswordSignIn = jest.fn();
const mockSetToken = jest.fn();
const mockReset = jest.fn();

jest.mock('../src/api/auth', () => ({
  loginWithPassword: (...args: unknown[]) =>
    mockPasswordSignIn(...args),
}));

jest.mock('../src/auth/tokenStore', () => ({
  setToken: (...args: unknown[]) => mockSetToken(...args),
}));

jest.mock('../src/auth/useGitHubLogin', () => ({
  useGitHubLogin: jest.fn(() => ({
    ready: true,
    signIn: mockGitHubSignIn,
    error: null,
  })),
}));

jest.mock('../src/auth/useGoogleWebLogin', () => ({
  useGoogleWebLogin: jest.fn(() => ({
    ready: true,
    signIn: mockGoogleWebSignIn,
    error: null,
  })),
}));

jest.mock('../src/auth/googleAndroid', () => ({
  signInWithGoogleAndroid: () => mockGoogleAndroidSignIn(),
}));

const navigation = {
  reset: mockReset,
} as any;

describe('Login screen', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockGitHubSignIn.mockResolvedValue(undefined);
    mockGoogleWebSignIn.mockResolvedValue(undefined);
    mockGoogleAndroidSignIn.mockResolvedValue(undefined);
    mockPasswordSignIn.mockResolvedValue({
      token: 'app-jwt',
      user: {
        id: 'user-1',
        username: 'demo',
        email: 'demo@example.com',
        role: 'USER',
      },
    });
    mockSetToken.mockResolvedValue(undefined);

    Object.defineProperty(Platform, 'OS', {
      value: 'web',
      configurable: true,
    });
  });

  test('renders password, GitHub, and Google login options', async () => {
    await render(<LoginScreen navigation={navigation} route={{} as any} />);

    expect(screen.getByRole('button', { name: 'GitHub' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Google' })).toBeTruthy();
    expect(screen.getByLabelText('Username')).toBeTruthy();
    expect(screen.getByLabelText('Password')).toBeTruthy();
    expect(
      screen.getByRole('button', {
        name: 'Sign in with username and password',
      })
    ).toBeTruthy();
    expect(screen.getByText('Anime & Manga Tracker')).toBeTruthy();
    expect(screen.getByText('Sign in')).toBeTruthy();
  });

  test('signs in with username and password and stores the JWT', async () => {
    await render(<LoginScreen navigation={navigation} route={{} as any} />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Username'), ' demo ');
    await user.type(
      screen.getByLabelText('Password'),
      'demo-password'
    );

    await waitFor(() => {
      expect(
        screen.getByRole('button', {
          name: 'Sign in with username and password',
        }).props.disabled
      ).not.toBe(true);
    });

    await user.press(
      screen.getByRole('button', {
        name: 'Sign in with username and password',
      })
    );

    await waitFor(() => {
      expect(mockPasswordSignIn).toHaveBeenCalledWith(
        'demo',
        'demo-password'
      );
      expect(mockSetToken).toHaveBeenCalledWith('app-jwt');
    });

    expect(mockReset).toHaveBeenCalledWith({
      index: 0,
      routes: [{ name: 'Home' }],
    });
  });

  test('disables password login when the fields are empty', async () => {
    await render(<LoginScreen navigation={navigation} route={{} as any} />);

    expect(
      screen.getByRole('button', {
        name: 'Sign in with username and password',
      }).props.accessibilityState.disabled
    ).toBe(true);
    expect(mockPasswordSignIn).not.toHaveBeenCalled();
  });

  test('shows an error when username and password are incorrect', async () => {
    mockPasswordSignIn.mockRejectedValue(
      new Error('API request failed with status 401')
    );

    await render(<LoginScreen navigation={navigation} route={{} as any} />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Username'), 'demo');
    await user.type(screen.getByLabelText('Password'), 'wrong');

    await waitFor(() => {
      expect(
        screen.getByRole('button', {
          name: 'Sign in with username and password',
        }).props.disabled
      ).not.toBe(true);
    });

    await user.press(
      screen.getByRole('button', {
        name: 'Sign in with username and password',
      })
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Invalid username or password.'
      );
    });

    expect(mockSetToken).not.toHaveBeenCalled();
    expect(mockReset).not.toHaveBeenCalled();
  });

  test('starts GitHub login when GitHub button is pressed', async () => {
    await render(<LoginScreen navigation={navigation} route={{} as any} />);

    fireEvent.press(
      screen.getByRole('button', {
        name: 'GitHub',
      })
    );

    await waitFor(() => {
      expect(mockGitHubSignIn).toHaveBeenCalledTimes(1);
    });
  });

  test('uses Google web login on web', async () => {
    await render(<LoginScreen navigation={navigation} route={{} as any} />);

    fireEvent.press(
      screen.getByRole('button', {
        name: 'Google',
      })
    );

    await waitFor(() => {
      expect(mockGoogleWebSignIn).toHaveBeenCalledTimes(1);
    });

    expect(mockGoogleAndroidSignIn).not.toHaveBeenCalled();
  });

  test('uses native Google login on Android and navigates home', async () => {
    Object.defineProperty(Platform, 'OS', {
      value: 'android',
      configurable: true,
    });

    await render(<LoginScreen navigation={navigation} route={{} as any} />);

    fireEvent.press(
      screen.getByRole('button', {
        name: 'Google',
      })
    );

    await waitFor(() => {
      expect(mockGoogleAndroidSignIn).toHaveBeenCalledTimes(1);
    });

    expect(mockGoogleWebSignIn).not.toHaveBeenCalled();

    await waitFor(() => {
      expect(mockReset).toHaveBeenCalledWith({
        index: 0,
        routes: [{ name: 'Home' }],
      });
    });
  });
});
