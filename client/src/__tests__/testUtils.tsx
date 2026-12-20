import type { ReactElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastContainer } from '../components/ui/ToastContainer';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import type {
  Application,
  ApplicationStatsData,
  RemindersData,
  User
} from '../types';

export function getMockUser(overrides: Partial<User> = {}): User {
  return {
    id: 'user-1',
    name: 'Arya Pathak',
    email: 'arya@example.com',
    createdAt: '2026-12-01T00:00:00.000Z',
    ...overrides
  };
}

export function getMockApplication(overrides: Partial<Application> = {}): Application {
  return {
    id: 'app-1',
    company: 'Stripe',
    role: 'Software Engineering Intern',
    location: 'Bengaluru / Hybrid',
    source: 'Referral',
    status: 'Interview',
    appliedDate: '2026-12-10T00:00:00.000Z',
    followUpDate: '2026-12-22T00:00:00.000Z',
    notes: 'Technical screen booked.',
    jobLink: 'https://stripe.com/jobs',
    createdAt: '2026-12-10T00:00:00.000Z',
    updatedAt: '2026-12-15T00:00:00.000Z',
    ...overrides
  };
}

export function getMockStats(
  overrides: Partial<ApplicationStatsData> = {}
): ApplicationStatsData {
  return {
    statusCounts: {
      Saved: 1,
      Applied: 3,
      Interview: 2,
      Offer: 1,
      Rejected: 1
    },
    monthlyApplications: [
      {
        month: '2026-11',
        label: 'Nov 2026',
        count: 3,
        appliedCount: 1,
        interviewCount: 1,
        offerCount: 1
      },
      {
        month: '2026-12',
        label: 'Dec 2026',
        count: 5,
        appliedCount: 2,
        interviewCount: 1,
        offerCount: 0
      }
    ],
    summary: {
      total: 8,
      activePipeline: 5,
      submittedCount: 7,
      responseRate: 57,
      offerRate: 14,
      overdueFollowUps: 1,
      dueSoonFollowUps: 2
    },
    ...overrides
  };
}

export function getMockReminders(overrides: Partial<RemindersData> = {}): RemindersData {
  return {
    overdue: [
      getMockApplication({
        id: 'rem-1',
        company: 'Vercel',
        role: 'Frontend Intern',
        status: 'Applied',
        followUpDate: '2026-12-15T00:00:00.000Z'
      })
    ],
    upcoming: [
      getMockApplication({
        id: 'rem-2',
        company: 'Stripe',
        role: 'SWE Intern',
        status: 'Interview',
        followUpDate: '2026-12-20T00:00:00.000Z'
      })
    ],
    counts: {
      overdue: 1,
      upcoming: 1,
      total: 2
    },
    ...overrides
  };
}

export function renderWithProviders(
  ui: ReactElement,
  { route = '/' }: { route?: string } = {}
) {
  const testQueryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false }
    }
  });

  return render(
    <QueryClientProvider client={testQueryClient}>
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={[route]}>
            <Routes>
              <Route path="*" element={ui} />
            </Routes>
          </MemoryRouter>
          <ToastContainer />
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
