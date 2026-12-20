import mongoose from 'mongoose';
import {
  APPLICATION_STATUSES,
  Application,
  type ApplicationStatus
} from '../models/Application.js';

export interface MonthlyApplicationStat {
  month: string;
  label: string;
  count: number;
  appliedCount: number;
  interviewCount: number;
  offerCount: number;
}

export interface ApplicationStatsResult {
  statusCounts: Record<ApplicationStatus, number>;
  monthlyApplications: MonthlyApplicationStat[];
  summary: {
    total: number;
    activePipeline: number;
    submittedCount: number;
    responseRate: number;
    offerRate: number;
    overdueFollowUps: number;
    dueSoonFollowUps: number;
  };
}

interface AggregationFacetOutput {
  byStatus: Array<{ _id: ApplicationStatus; count: number }>;
  byMonth: Array<{
    _id: string;
    count: number;
    appliedCount: number;
    interviewCount: number;
    offerCount: number;
  }>;
  followUpSummary: Array<{
    overdue: number;
    dueSoon: number;
  }>;
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
];

function formatMonthLabel(ym: string): string {
  const [year, monthStr] = ym.split('-');
  const monthIdx = Number(monthStr) - 1;
  const monthName = MONTH_NAMES[monthIdx] ?? monthStr;
  return `${monthName} ${year}`;
}

export async function getApplicationStats(userId: string): Promise<ApplicationStatsResult> {
  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);

  const sevenDaysFromNow = new Date(startOfToday);
  sevenDaysFromNow.setUTCDate(sevenDaysFromNow.getUTCDate() + 7);
  sevenDaysFromNow.setUTCHours(23, 59, 59, 999);

  const [facetResult] = await Application.aggregate<AggregationFacetOutput>([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId)
      }
    },
    {
      $facet: {
        byStatus: [
          {
            $group: {
              _id: '$status',
              count: { $sum: 1 }
            }
          }
        ],
        byMonth: [
          {
            $addFields: {
              effectiveDate: { $ifNull: ['$appliedDate', '$createdAt'] }
            }
          },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: '%Y-%m',
                  date: '$effectiveDate'
                }
              },
              count: { $sum: 1 },
              appliedCount: {
                $sum: { $cond: [{ $eq: ['$status', 'Applied'] }, 1, 0] }
              },
              interviewCount: {
                $sum: { $cond: [{ $eq: ['$status', 'Interview'] }, 1, 0] }
              },
              offerCount: {
                $sum: { $cond: [{ $eq: ['$status', 'Offer'] }, 1, 0] }
              }
            }
          },
          { $sort: { _id: 1 } }
        ],
        followUpSummary: [
          {
            $match: {
              followUpDate: { $ne: null },
              status: { $nin: ['Offer', 'Rejected'] }
            }
          },
          {
            $group: {
              _id: null,
              overdue: {
                $sum: { $cond: [{ $lt: ['$followUpDate', startOfToday] }, 1, 0] }
              },
              dueSoon: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $gte: ['$followUpDate', startOfToday] },
                        { $lte: ['$followUpDate', sevenDaysFromNow] }
                      ]
                    },
                    1,
                    0
                  ]
                }
              }
            }
          }
        ]
      }
    }
  ]);

  const statusCounts = APPLICATION_STATUSES.reduce(
    (acc, status) => {
      acc[status] = 0;
      return acc;
    },
    {} as Record<ApplicationStatus, number>
  );

  for (const row of facetResult?.byStatus ?? []) {
    if (row._id in statusCounts) {
      statusCounts[row._id] = row.count;
    }
  }

  const monthlyApplications: MonthlyApplicationStat[] = (facetResult?.byMonth ?? []).map((row) => ({
    month: row._id,
    label: formatMonthLabel(row._id),
    count: row.count,
    appliedCount: row.appliedCount,
    interviewCount: row.interviewCount,
    offerCount: row.offerCount
  }));

  const total = APPLICATION_STATUSES.reduce((sum, status) => sum + statusCounts[status], 0);
  const activePipeline = statusCounts.Applied + statusCounts.Interview;
  const submittedCount =
    statusCounts.Applied + statusCounts.Interview + statusCounts.Offer + statusCounts.Rejected;
  const respondedCount = statusCounts.Interview + statusCounts.Offer + statusCounts.Rejected;

  const responseRate = submittedCount > 0 ? Math.round((respondedCount / submittedCount) * 100) : 0;
  const offerRate = submittedCount > 0 ? Math.round((statusCounts.Offer / submittedCount) * 100) : 0;
  const followUpRow = facetResult?.followUpSummary?.[0];

  return {
    statusCounts,
    monthlyApplications,
    summary: {
      total,
      activePipeline,
      submittedCount,
      responseRate,
      offerRate,
      overdueFollowUps: followUpRow?.overdue ?? 0,
      dueSoonFollowUps: followUpRow?.dueSoon ?? 0
    }
  };
}
