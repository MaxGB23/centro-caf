import prisma from "@/core/db/prisma";

export const getAnalyticsData = async () => {
  const now = new Date();
  
  // Start of current month
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  
  // Start of 3 months ago
  const startOfThreeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 1);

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
