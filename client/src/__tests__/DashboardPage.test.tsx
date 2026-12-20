import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { apiClient, ApiClientError, TOKEN_STORAGE_KEY } from '../lib/api';
import { DashboardPage } from '../pages/DashboardPage';
import {
  getMockApplication,
  getMockReminders,
  getMockStats,
  getMockUser,
  renderWithProviders
} from './testUtils';

describe('DashboardPage States & Analytics', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.setItem(TOKEN_STORAGE_KEY, 'test-token');
  });

  it('shows loading skeleton initially and renders stats, chart, and reminders when loaded', async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/auth/me') {
        return { data: { success: true, data: { user: getMockUser() } } };
      }
      if (url === '/applications/stats') {
        return { data: { success: true, data: getMockStats() } };
      }
      if (url === '/applications/reminders') {
        return { data: { success: true, data: getMockReminders() } };
      }
      if (url === '/applications') {
        return {
          data: {
            success: true,
            data: {
              items: [getMockApplication()],
              pagination: {
                page: 1,
                limit: 5,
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

    renderWithProviders(<DashboardPage />);
    expect(screen.getByLabelText(/loading dashboard/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('57%')).toBeInTheDocument();
    });

    expect(screen.getByText('Total Tracked')).toBeInTheDocument();
    expect(screen.getByText('Pipeline Stage Distribution')).toBeInTheDocument();
    expect(screen.getByText('Applications per Month')).toBeInTheDocument();
    expect(screen.getByText('Follow-up Radar')).toBeInTheDocument();
    expect(screen.getByText('Vercel')).toBeInTheDocument();

    // Verify chart has accessible data-table toggle
    await user.click(screen.getByRole('button', { name: /data table/i }));
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText('Nov 2026')).toBeInTheDocument();
    expect(screen.getByText('Dec 2026')).toBeInTheDocument();
  });

  it('shows empty state when user has zero applications', async () => {
    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/auth/me') {
        return { data: { success: true, data: { user: getMockUser() } } };
      }
      if (url === '/applications/stats') {
        return {
          data: {
            success: true,
            data: getMockStats({
              statusCounts: { Saved: 0, Applied: 0, Interview: 0, Offer: 0, Rejected: 0 },
              monthlyApplications: [],
              summary: {
                total: 0,
                activePipeline: 0,
                submittedCount: 0,
                responseRate: 0,
                offerRate: 0,
                overdueFollowUps: 0,
                dueSoonFollowUps: 0
              }
            })
          }
        };
      }
      if (url === '/applications/reminders') {
        return {
          data: {
            success: true,
            data: getMockReminders({ overdue: [], upcoming: [], counts: { overdue: 0, upcoming: 0, total: 0 } })
          }
        };
      }
      return {
        data: {
          success: true,
          data: {
            items: [],
            pagination: { page: 1, limit: 5, total: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false }
          }
        }
      };
    });

    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText(/your applytrack ledger is empty/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /log first application/i })).toBeInTheDocument();
  });

  it('renders actionable error state with retry when stats fail to load', async () => {
    const user = userEvent.setup();
    let failStats = true;

    vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
      if (url === '/auth/me') {
        return { data: { success: true, data: { user: getMockUser() } } };
      }
      if (url === '/applications/stats') {
        if (failStats) {
          throw new ApiClientError('Database connection timed out', 500, 'INTERNAL_ERROR');
        }
        return { data: { success: true, data: getMockStats() } };
      }
      if (url === '/applications/reminders') {
        return { data: { success: true, data: getMockReminders() } };
      }
      return {
        data: {
          success: true,
          data: {
            items: [],
            pagination: { page: 1, limit: 5, total: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false }
          }
        }
      };
    });

    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Database connection timed out');
    });

    failStats = false;
    await user.click(screen.getByRole('button', { name: /try again/i }));

    await waitFor(() => {
      expect(screen.getByText('57%')).toBeInTheDocument();
    });
  });
});
