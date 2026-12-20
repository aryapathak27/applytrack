import bcrypt from 'bcryptjs';
import { Application, type ApplicationStatus } from '../models/Application.js';
import { User } from '../models/User.js';

export const DEMO_ACCOUNT = {
  name: 'Arya Demo',
  email: 'demo@applytrack.dev',
  password: 'DemoPass123!'
};

function relativeDate(daysOffset: number): Date {
  const d = new Date();
  d.setUTCHours(10, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + daysOffset);
  return d;
}

interface SeedEntry {
  company: string;
  role: string;
  location: string;
  source: string;
  status: ApplicationStatus;
  appliedDate: Date | null;
  followUpDate: Date | null;
  notes: string;
  jobLink: string;
}

function getDemoApplications(): SeedEntry[] {
  return [
    {
      company: 'Stripe',
      role: 'Software Engineering Intern (Core Payments)',
      location: 'Bengaluru / Hybrid',
      source: 'Referral',
      status: 'Interview',
      appliedDate: relativeDate(-14),
      followUpDate: relativeDate(2),
      notes: 'Completed OA (96%). Technical architecture + pairing round scheduled this week.',
      jobLink: 'https://stripe.com/jobs/university'
    },
    {
      company: 'Linear',
      role: 'Product Engineering Intern',
      location: 'Remote',
      source: 'Company Site',
      status: 'Offer',
      appliedDate: relativeDate(-38),
      followUpDate: null,
      notes: 'Final founders chat went super well. Reviewing offer letter terms.',
      jobLink: 'https://linear.app/careers'
    },
    {
      company: 'Vercel',
      role: 'Frontend Platform Intern',
      location: 'Remote',
      source: 'LinkedIn',
      status: 'Applied',
      appliedDate: relativeDate(-5),
      followUpDate: relativeDate(-1),
      notes: 'Included Next.js/Vite open-source PR links in cover note. Follow up with recruiter.',
      jobLink: 'https://vercel.com/careers'
    },
    {
      company: 'Razorpay',
      role: 'Backend SDE Intern',
      location: 'Bengaluru',
      source: 'Campus',
      status: 'Interview',
      appliedDate: relativeDate(-22),
      followUpDate: relativeDate(1),
      notes: 'DSA round cleared; waiting on system design slot confirmation.',
      jobLink: 'https://razorpay.com/jobs/'
    },
    {
      company: 'Figma',
      role: 'Software Engineer Intern — Rendering',
      location: 'San Francisco / Hybrid',
      source: 'Company Site',
      status: 'Applied',
      appliedDate: relativeDate(-9),
      followUpDate: relativeDate(4),
      notes: 'Submitted portfolio with WebGL canvas project.',
      jobLink: 'https://www.figma.com/careers/'
    },
    {
      company: 'Datadog',
      role: 'Distributed Systems Intern',
      location: 'Remote',
      source: 'Cold Email',
      status: 'Rejected',
      appliedDate: relativeDate(-48),
      followUpDate: null,
      notes: 'Reached HM screen; feedback: focus on Go concurrency projects for next cycle.',
      jobLink: 'https://careers.datadoghq.com/'
    },
    {
      company: 'Postman',
      role: 'Full Stack Engineering Intern',
      location: 'Bengaluru',
      source: 'Wellfound',
      status: 'Applied',
      appliedDate: relativeDate(-18),
      followUpDate: relativeDate(-2),
      notes: 'Overdue follow-up — send polite nudge to engineering manager on LinkedIn.',
      jobLink: 'https://www.postman.com/company/careers/'
    },
    {
      company: 'Cloudflare',
      role: 'Systems Engineering Intern',
      location: 'Remote',
      source: 'Company Site',
      status: 'Saved',
      appliedDate: null,
      followUpDate: relativeDate(3),
      notes: 'Tailor resume to highlight Workers & edge caching benchmark.',
      jobLink: 'https://www.cloudflare.com/careers/'
    },
    {
      company: 'Atlassian',
      role: 'SDE Intern (Summer 2027)',
      location: 'Bengaluru',
      source: 'LinkedIn',
      status: 'Rejected',
      appliedDate: relativeDate(-72),
      followUpDate: null,
      notes: 'Automated OA completed; role filled for current cohort.',
      jobLink: 'https://www.atlassian.com/company/careers'
    },
    {
      company: 'Supabase',
      role: 'Developer Experience Intern',
      location: 'Remote',
      source: 'Company Site',
      status: 'Saved',
      appliedDate: null,
      followUpDate: relativeDate(6),
      notes: 'Build small demo using Postgres RLS + Edge Functions before submitting.',
      jobLink: 'https://supabase.com/careers'
    },
    {
      company: 'Zerodha',
      role: 'Full Stack Intern (Kite Web)',
      location: 'Bengaluru',
      source: 'Referral',
      status: 'Applied',
      appliedDate: relativeDate(-34),
      followUpDate: null,
      notes: 'Referred by alumnus; recruiter confirmed resume is in review.',
      jobLink: 'https://zerodha.com/careers/'
    },
    {
      company: 'Anthropic',
      role: 'Software Engineering Intern',
      location: 'San Francisco',
      source: 'Company Site',
      status: 'Applied',
      appliedDate: relativeDate(-64),
      followUpDate: null,
      notes: 'Submitted strong TypeScript + agent tooling project summary.',
      jobLink: 'https://www.anthropic.com/careers'
    }
  ];
}

export async function ensureDemoAccountSeeded(): Promise<{ seeded: boolean; email: string }> {
  let demoUser = await User.findOne({ email: DEMO_ACCOUNT.email });

  if (!demoUser) {
    const passwordHash = await bcrypt.hash(DEMO_ACCOUNT.password, 10);
    demoUser = await User.create({
      name: DEMO_ACCOUNT.name,
      email: DEMO_ACCOUNT.email,
      passwordHash
    });
  }

  const existingCount = await Application.countDocuments({ userId: demoUser._id });
  if (existingCount > 0) {
    return { seeded: false, email: DEMO_ACCOUNT.email };
  }

  const entries = getDemoApplications().map((entry) => ({
    ...entry,
    userId: demoUser._id
  }));

  await Application.insertMany(entries);
  return { seeded: true, email: DEMO_ACCOUNT.email };
}
