import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { apiClient, ApiClientError, TOKEN_STORAGE_KEY } from '../lib/api';
import { ApplicationsPage } from '../pages/ApplicationsPage';
import { getMockApplication, getMockUser, renderWithProviders } from './testUtils';

describe('ApplicationsPage CRUD, Filtering & States', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.setItem(TOKEN_STORAGE_KEY, 'test-token');
  });

  it('renders applications table, supports status filtering, and triggers CSV export', async () => {
    const user = userEvent.setup();
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const getSpy = vi.spyOn(apiClient, 'get').mockImplementation(async (url: string, config) => {
      if (url === '/auth/me') {
        return { data: { success: true, data: { user: getMockUser() } } };
      }
      if (url === '/applications/export') {
        return { data: new Blob(['Company,Role\nStripe,SWE Intern']) };
      }
      if (url === '/applications') {
        const statusParam = (config?.params as { status?: string } | undefined)?.status;
        if (statusParam === 'Offer') {
          return {
            data: {
              success: true,
              data: {
                items: [],
                pagination: {
                  page: 1,
                  limit: 10,
                  total: 0,
                  totalPages: 0,
                  hasNextPage: false,
                  hasPrevPage: false
                }
              }
            }
          };
        }
        return {
          data: {
            success: true,
            data: {
              items: [getMockApplication()],
              pagination: {
                page: 1,
                limit: 10,
                total: 1,
                totalPages: 1,
                hasNextPage: false,
                hasPrevPage: false
              }
            }
          }
        };
      }
      throw new Error(`Unexpected GET ${url}`);
    });

    renderWithProviders(<ApplicationsPage />, { route: '/applications' });
    expect(screen.getByLabelText(/loading applications/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByText('Stripe').length).toBeGreaterThan(0);
    });

    // Export CSV works
    await user.click(screen.getByRole('button', { name: /export csv/i }));
    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledWith(
        '/applications/export',
        expect.objectContaining({ responseType: 'blob' })
      );
    });
    expect(clickSpy).toHaveBeenCalled();

    // Filter to Offer shows contextual empty state with Clear All Filters
    await user.click(screen.getByRole('button', { name: 'Offer' }));
    await waitFor(() => {
      expect(screen.getByText(/no matching applications/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /clear all filters/i })).toBeInTheDocument();
  });

  it('creates a new application via modal and displays server field validation errors', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/auth/me') {
        return { data: { success: true, data: { user: getMockUser() } } };
      }
      return {
        data: {
          success: true,
          data: {
            items: [],
            pagination: {
              page: 1,
              limit: 10,
              total: 0,
              totalPages: 0,
              hasNextPage: false,
              hasPrevPage: false
            }
          }
        }
      };
    });

    const postSpy = vi
      .spyOn(apiClient, 'post')
      .mockRejectedValueOnce(
        new ApiClientError('Request validation failed', 400, 'VALIDATION_ERROR', [
          { field: 'jobLink', message: 'Job link must be a valid URL' }
        ])
      )
      .mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            application: getMockApplication({ id: 'app-new', company: 'Linear', role: 'Product Intern' })
          }
        }
      });

    renderWithProviders(<ApplicationsPage />, { route: '/applications' });

    await waitFor(() => {
      expect(screen.getByText(/no applications tracked yet/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /add first application/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Client validation catches missing fields
    await user.click(screen.getByRole('button', { name: /create application/i }));
    expect(screen.getByText('Company name is required')).toBeInTheDocument();
    expect(screen.getByText('Role title is required')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/company/i), 'Linear');
    await user.type(screen.getByLabelText(/role/i), 'Product Intern');
    await user.click(screen.getByRole('button', { name: /create application/i }));

    // Server field validation rendered
    await waitFor(() => {
      expect(screen.getByText('Job link must be a valid URL')).toBeInTheDocument();
    });

    // Second submission succeeds
    await user.click(screen.getByRole('button', { name: /create application/i }));
    await waitFor(() => {
      expect(postSpy).toHaveBeenCalledTimes(2);
    });
  });

  it('shows error state when list fails to load', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/auth/me') {
        return { data: { success: true, data: { user: getMockUser() } } };
      }
      throw new ApiClientError('Server unavailable', 503, 'SERVICE_UNAVAILABLE');
    });

    renderWithProviders(<ApplicationsPage />, { route: '/applications' });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Server unavailable');
    });
  });
});
