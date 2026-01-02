import prisma from "@/core/db/prisma";

export async function getAnalyticsChartData() {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 365);
  startDate.setHours(0, 0, 0, 0); // Start of the first day

  // Fetch payments in the last 365 days
  const payments = await prisma.payment.findMany({
    where: {
      paymentDate: {
        gte: startDate,
      },
    },
    select: {
      amount: true,
      paymentDate: true,
    },
  });

  // Fetch packages starting in the last 365 days
  // Use distinct clientId per day? No, user said "client is active if they have at least one package..."
  // If a client starts 2 packages on the same day, do we count them twice? 
  // "considering that a client is active if they have at least one package" -> imply Unique Clients.
  // But usually this chart shows volume. Let's count unique clients per day.
  const packages = await prisma.clientPackage.findMany({
    where: {
      startDate: {
        gte: startDate,
      },
    },
    select: {
      clientId: true,
      startDate: true,
    },
  });

  // Aggregate in memory
  // Map: 'YYYY-MM-DD' -> { date, ganancias, pacientesSet<clientId> }
  const dailyData: Record<string, { date: string; ganancias: number; activeClients: Set<string> }> = {};

  // Initialize all days (optional, but good for charts to have 0s)
  for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
    const key = d.toISOString().split('T')[0];
    dailyData[key] = { date: key, ganancias: 0, activeClients: new Set() };
  }

  // Aggregate Payments
  for (const p of payments) {
    if (!p.paymentDate) continue; // Should not happen given schema default now(), but maybe manual nulls
    const key = p.paymentDate.toISOString().split('T')[0];
    if (dailyData[key]) {
      dailyData[key].ganancias += p.amount;
    } else {
        // Fallback if date logic is slightly off (e.g. timezone) or specific bounds
        // Usually safe to ignore or create entry if within range, but we init all days.
        // If paymentDate is outside (e.g. today a few hours ahead due to TZ), handle it?
        // Let's safe check or create
        if (!dailyData[key]) {
             dailyData[key] = { date: key, ganancias: 0, activeClients: new Set() };
        }
        dailyData[key].ganancias += p.amount;
    }
  }

  // Aggregate Packages (Active Clients)
  for (const pkg of packages) {
    const key = pkg.startDate.toISOString().split('T')[0];
    if (dailyData[key]) {
      dailyData[key].activeClients.add(pkg.clientId);
    } else {
        if (!dailyData[key]) {
            dailyData[key] = { date: key, ganancias: 0, activeClients: new Set() };
       }
      dailyData[key].activeClients.add(pkg.clientId);
    }
  }

  // Convert to array
  const result = Object.values(dailyData).sort((a, b) => a.date.localeCompare(b.date)).map(item => ({
    date: item.date,
    ganancias: item.ganancias,
    pacientes: item.activeClients.size
  }));

  return result;
}
