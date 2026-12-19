const Incident = require("../models/Incident");

async function getStats(req, res) {
  const now = new Date();
  const start = new Date(now);
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - 13);
  const weekStart = new Date(now);
  weekStart.setUTCHours(0, 0, 0, 0);
  weekStart.setUTCDate(weekStart.getUTCDate() - ((weekStart.getUTCDay() + 6) % 7));

  const [
    byStatus,
    bySeverity,
    byEnvironment,
    byService,
    byCloudProvider,
    daily,
    mttr,
    resolvedThisWeek,
  ] =
    await Promise.all([
      Incident.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Incident.aggregate([{ $group: { _id: "$severity", count: { $sum: 1 } } }]),
      Incident.aggregate([{ $group: { _id: "$environment", count: { $sum: 1 } } }]),
      Incident.aggregate([{ $group: { _id: "$service", count: { $sum: 1 } } }]),
      Incident.aggregate([{ $group: { _id: "$cloudProvider", count: { $sum: 1 } } }]),
      Incident.aggregate([
        { $match: { createdAt: { $gte: start, $lte: now } } },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Incident.aggregate([
        { $match: { status: "resolved", resolvedAt: { $ne: null } } },
        {
          $group: {
            _id: null,
            averageMinutes: {
              $avg: { $divide: [{ $subtract: ["$resolvedAt", "$createdAt"] }, 60000] },
            },
          },
        },
      ]),
      Incident.countDocuments({ status: "resolved", resolvedAt: { $gte: weekStart, $lte: now } }),
    ]);

  const totals = await Incident.countDocuments();
  const dailyCounts = new Map(daily.map((item) => [item._id, item.count]));
  const incidentsPerDay = Array.from({ length: 14 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const key = date.toISOString().slice(0, 10);
    return { date: key, count: dailyCounts.get(key) || 0 };
  });

  return res.json({
    success: true,
    data: {
      total: totals,
      byStatus,
      bySeverity,
      byEnvironment,
      byService,
      byCloudProvider,
      incidentsPerDay,
      mttrMinutes: mttr[0] ? Math.round(mttr[0].averageMinutes * 100) / 100 : 0,
      resolvedThisWeek,
    },
  });
}

module.exports = { getStats };
