import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { apiClient, ApiClientError } from '../lib/api';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { getMockUser, renderWithProviders } from './testUtils';

describe('Auth Pages', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('validates login inputs locally and surfaces API 401 errors clearly', async () => {
    const user = userEvent.setup();
    const postSpy = vi
      .spyOn(apiClient, 'post')
      .mockRejectedValueOnce(new ApiClientError('Invalid email or password', 401, 'UNAUTHORIZED'));

    renderWithProviders(<LoginPage />, { route: '/login' });

    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please enter both your email and password.'
    );
    expect(postSpy).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/email address/i), 'arya@example.com');
    await user.type(screen.getByLabelText(/password/i), 'WrongPass1!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password');
    });
  });

  it('supports one-click demo login', async () => {
    const user = userEvent.setup();
    const demoUser = getMockUser({ name: 'Arya Demo', email: 'demo@applytrack.dev' });
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { success: true, data: { user: demoUser } }
    });
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          token: 'demo-jwt-token',
          user: demoUser
        }
      }
    });

    renderWithProviders(<LoginPage />, { route: '/login' });

    await user.click(screen.getByRole('button', { name: /try demo account/i }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/auth/login', {
        email: 'demo@applytrack.dev',
        password: 'DemoPass123!'
      });
    });
  });

  it('validates registration password rules and submits valid registration payload', async () => {
    const user = userEvent.setup();
    const registeredUser = getMockUser();
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: { success: true, data: { user: registeredUser } }
    });
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          token: 'new-jwt-token',
          user: registeredUser
        }
      }
    });

    renderWithProviders(<RegisterPage />, { route: '/register' });

    await user.type(screen.getByLabelText(/full name/i), 'Arya Pathak');
    await user.type(screen.getByLabelText(/email address/i), 'arya@example.com');
    await user.type(screen.getByLabelText(/password/i), 'weak');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(
      screen.getByText(/password must be 8\+ characters/i)
    ).toBeInTheDocument();
    expect(postSpy).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText(/password/i));
    await user.type(screen.getByLabelText(/password/i), 'StrongPass1!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledWith('/auth/register', {
        name: 'Arya Pathak',
        email: 'arya@example.com',
        password: 'StrongPass1!'
      });
    });
  });
});
