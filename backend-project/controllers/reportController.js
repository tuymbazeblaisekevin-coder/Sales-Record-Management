const Sale = require('../models/Sale');
const Customer = require('../models/Customer');
const Product = require('../models/Product');

// Helper: get date range
const getDateRange = (type) => {
  const now = new Date();
  let start, end;

  if (type === 'daily') {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  } else if (type === 'weekly') {
    const day = now.getDay(); // 0=Sun
    const diff = now.getDate() - day + (day === 0 ? -6 : 1); // Monday
    start = new Date(now.setDate(diff));
    start.setHours(0, 0, 0, 0);
    end = new Date(start);
    end.setDate(start.getDate() + 6);
    end.setHours(23, 59, 59, 999);
  } else if (type === 'monthly') {
    start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
    end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  }

  return { start, end };
};

// @desc    Get report (daily/weekly/monthly)
const getReport = async (req, res, next, type) => {
  try {
    const { start, end } = getDateRange(type);

    const sales = await Sale.find({ salesDate: { $gte: start, $lte: end } })
      .populate('customerId', 'customerNumber firstName lastName')
      .populate('productId', 'productCode productName unitPrice quantitySold')
      .sort({ salesDate: -1 });

    const totalRevenue = sales.reduce((sum, s) => sum + s.totalAmountPaid, 0);

    // Unique customers and products
    const uniqueCustomers = new Set(sales.map((s) => s.customerId?._id?.toString())).size;
    const uniqueProducts = new Set(sales.map((s) => s.productId?._id?.toString())).size;

    // Total counts
    const totalCustomers = await Customer.countDocuments();
    const totalProducts = await Product.countDocuments();
    const totalSales = await Sale.countDocuments();
    const totalAllRevenue = (await Sale.aggregate([{ $group: { _id: null, total: { $sum: '$totalAmountPaid' } } }]))[0]?.total || 0;

    res.json({
      success: true,
      reportType: type,
      period: { start, end },
      summary: {
        totalSalesInPeriod: sales.length,
        totalRevenueInPeriod: totalRevenue,
        customersServed: uniqueCustomers,
        productsSold: uniqueProducts,
        totalCustomers,
        totalProducts,
        totalSales,
        totalRevenue: totalAllRevenue,
      },
      data: sales,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Daily report
// @route   GET /api/reports/daily
const getDailyReport = (req, res, next) => getReport(req, res, next, 'daily');

// @desc    Weekly report
// @route   GET /api/reports/weekly
const getWeeklyReport = (req, res, next) => getReport(req, res, next, 'weekly');

// @desc    Monthly report
// @route   GET /api/reports/monthly
const getMonthlyReport = (req, res, next) => getReport(req, res, next, 'monthly');

// @desc    Dashboard stats
// @route   GET /api/reports/dashboard
const getDashboardStats = async (req, res, next) => {
  try {
    const now = new Date();

    // Today
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    // This week
    const day = now.getDay();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - day + (day === 0 ? -6 : 1));
    weekStart.setHours(0, 0, 0, 0);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    // This month
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    const [
      totalCustomers,
      totalProducts,
      totalSales,
      revenueAgg,
      todaySales,
      todayRevenueAgg,
      weeklySales,
      weeklyRevenueAgg,
      monthlySales,
      monthlyRevenueAgg,
      recentSales,
      topProducts,
    ] = await Promise.all([
      Customer.countDocuments(),
      Product.countDocuments(),
      Sale.countDocuments(),
      Sale.aggregate([{ $group: { _id: null, total: { $sum: '$totalAmountPaid' } } }]),
      Sale.countDocuments({ salesDate: { $gte: todayStart, $lte: todayEnd } }),
      Sale.aggregate([{ $match: { salesDate: { $gte: todayStart, $lte: todayEnd } } }, { $group: { _id: null, total: { $sum: '$totalAmountPaid' } } }]),
      Sale.countDocuments({ salesDate: { $gte: weekStart, $lte: weekEnd } }),
      Sale.aggregate([{ $match: { salesDate: { $gte: weekStart, $lte: weekEnd } } }, { $group: { _id: null, total: { $sum: '$totalAmountPaid' } } }]),
      Sale.countDocuments({ salesDate: { $gte: monthStart, $lte: monthEnd } }),
      Sale.aggregate([{ $match: { salesDate: { $gte: monthStart, $lte: monthEnd } } }, { $group: { _id: null, total: { $sum: '$totalAmountPaid' } } }]),
      Sale.find()
        .populate('customerId', 'firstName lastName')
        .populate('productId', 'productName')
        .sort({ createdAt: -1 })
        .limit(5),
      Sale.aggregate([
        { $group: { _id: '$productId', totalSales: { $sum: 1 }, totalRevenue: { $sum: '$totalAmountPaid' } } },
        { $sort: { totalSales: -1 } },
        { $limit: 5 },
        { $lookup: { from: 'products', localField: '_id', foreignField: '_id', as: 'product' } },
        { $unwind: '$product' },
      ]),
    ]);

    res.json({
      success: true,
      data: {
        totalCustomers,
        totalProducts,
        totalSales,
        totalRevenue: revenueAgg[0]?.total || 0,
        todaySales,
        todayRevenue: todayRevenueAgg[0]?.total || 0,
        weeklySales,
        weeklyRevenue: weeklyRevenueAgg[0]?.total || 0,
        monthlySales,
        monthlyRevenue: monthlyRevenueAgg[0]?.total || 0,
        recentSales,
        topProducts,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDailyReport, getWeeklyReport, getMonthlyReport, getDashboardStats };
