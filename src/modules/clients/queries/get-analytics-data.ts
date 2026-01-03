import prisma from "@/core/db/prisma";

import { getCDMXLast3MonthsRange, getCDMXMonthRange } from "@/shared/utils/date-helpers";

export const getAnalyticsData = async () => {
  const { start: startOfMonth } = getCDMXMonthRange();
  const { start: startOfThreeMonthsAgo } = getCDMXLast3MonthsRange();

  const [monthlyEarnings, threeMonthsEarnings, historicalEarnings] = await Promise.all([
    // Monthly Earnings
    prisma.payment.aggregate({
      where: {
        paymentDate: {
          gte: startOfMonth,
        },
      },
      _sum: {
        amount: true,
      },
    }),
    
    // Last 3 Months Earnings
    prisma.payment.aggregate({
      where: {
        paymentDate: {
          gte: startOfThreeMonthsAgo,
        },
      },
      _sum: {
        amount: true,
      },
    }),

    // Historical earnings (total of all payments)
    prisma.payment.aggregate({
      _sum: {
        amount: true,
      },
    }),
  ]);

  return {
    monthlyEarnings: monthlyEarnings._sum.amount ?? 0,
    threeMonthsEarnings: threeMonthsEarnings._sum.amount ?? 0,
    historicalEarnings: historicalEarnings._sum.amount ?? 0,
  };
};
