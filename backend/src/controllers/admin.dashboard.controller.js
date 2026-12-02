import User from '../models/User.js';
import Order from '../models/Order.js';
import Subscription from '../models/Subscription.js';
import Ticket from '../models/Ticket.js';
import { AffiliateCommission } from '../models/Affiliate.js';
import ActivityLog from '../models/ActivityLog.js';
import SiteSettings from '../models/SiteSettings.js';

export const getDashboardOverview = async (req, res) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay()); // Sunday

    const [
      last5Customers,
      last5Payments,
      openTicketsCount,
      pendingUsers,
      activeUsers,
      expiredUsers,
      totalUsers,
      todayOrders,
      weekOrders,
      todayRegistrations,
      weekRegistrations,
      todayCancellations,
      weekCancellations,
      todayCommissions,
      weekCommissions,
      recentActivity,
      settings
    ] = await Promise.all([
      User.find({ role: 'CUSTOMER' }).sort({ createdAt: -1 }).limit(5).select('name username email status totalPayments createdAt avatarUrl crmStage'),
      Order.find().sort({ createdAt: -1 }).limit(5).populate('user', 'name username email').populate('product', 'title'),
      Ticket.countDocuments({ status: { $in: ['OPEN', 'IN_PROGRESS'] } }),
      User.countDocuments({ status: 'PENDING', role: 'CUSTOMER' }),
      User.countDocuments({ status: 'ACTIVE', role: 'CUSTOMER' }),
      User.countDocuments({ status: 'EXPIRED', role: 'CUSTOMER' }),
      User.countDocuments({ role: 'CUSTOMER' }),
      Order.find({ createdAt: { $gte: startOfToday } }),
      Order.find({ createdAt: { $gte: startOfWeek } }),
      User.countDocuments({ role: 'CUSTOMER', createdAt: { $gte: startOfToday } }),
      User.countDocuments({ role: 'CUSTOMER', createdAt: { $gte: startOfWeek } }),
      Subscription.countDocuments({ status: 'CANCELED', updatedAt: { $gte: startOfToday } }),
      Subscription.countDocuments({ status: 'CANCELED', updatedAt: { $gte: startOfWeek } }),
      AffiliateCommission.find({ createdAt: { $gte: startOfToday } }),
      AffiliateCommission.find({ createdAt: { $gte: startOfWeek } }),
      ActivityLog.find().sort({ createdAt: -1 }).limit(8),
      SiteSettings.findOne({ key: 'global' })
    ]);

    const calcOrderStats = (orders) => ({
      paymentsCount: orders.filter(o => o.status === 'COMPLETED').length,
      paymentsRevenue: orders.filter(o => o.status === 'COMPLETED').reduce((acc, o) => acc + o.amount, 0),
      refundsCount: orders.filter(o => o.status === 'REFUNDED').length,
      rebillsCount: orders.filter(o => o.isRebill && o.status === 'COMPLETED').length
    });

    const todayOrderSummary = calcOrderStats(todayOrders);
    const weekOrderSummary = calcOrderStats(weekOrders);

    const todayCommissionSum = todayCommissions.reduce((s, c) => s + c.commissionAmount, 0);
    const weekCommissionSum = weekCommissions.reduce((s, c) => s + c.commissionAmount, 0);

    // Free active users (Active users with 0 payments)
    const activeFreeUsers = await User.countDocuments({ role: 'CUSTOMER', status: 'ACTIVE', totalPayments: 0 });
    const paidActiveUsers = Math.max(0, activeUsers - activeFreeUsers);

    res.json({
      notices: {
        openTickets: openTicketsCount,
        cronEnabled: settings?.cronEnabled ?? true,
        autoresponderEnabled: settings?.autoresponderEnabled ?? true
      },
      today: {
        dateLabel: startOfToday.toLocaleDateString(),
        payments: todayOrderSummary.paymentsCount,
        revenue: todayOrderSummary.paymentsRevenue,
        refunds: todayOrderSummary.refundsCount,
        affiliateCommission: todayCommissionSum,
        registrations: todayRegistrations,
        cancellations: todayCancellations,
        rebills: todayOrderSummary.rebillsCount
      },
      thisWeek: {
        payments: weekOrderSummary.paymentsCount,
        revenue: weekOrderSummary.paymentsRevenue,
        refunds: weekOrderSummary.refundsCount,
        affiliateCommission: weekCommissionSum,
        registrations: weekRegistrations,
        cancellations: weekCancellations,
        rebills: weekOrderSummary.rebillsCount
      },
      usersReport: {
        pending: pendingUsers,
        active: paidActiveUsers,
        expired: expiredUsers,
        activeFree: activeFreeUsers,
        total: totalUsers
      },
      last5Customers,
      last5Payments,
      recentActivity
    });
  } catch (err) {
    console.error('Dashboard overview error:', err);
    res.status(500).json({ error: 'Failed to load dashboard overview.' });
  }
};
