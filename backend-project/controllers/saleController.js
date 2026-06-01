const Sale = require('../models/Sale');
const Customer = require('../models/Customer');
const Product = require('../models/Product');

// @desc    Add new sale
// @route   POST /api/sales
// @access  Private
const addSale = async (req, res, next) => {
  try {
    const { invoiceNumber, customerId, productId, salesDate, paymentMethod, totalAmountPaid } = req.body;

    const existing = await Sale.findOne({ invoiceNumber });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Invoice number already exists' });
    }

    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const sale = await Sale.create({
      invoiceNumber,
      customerId,
      productId,
      salesDate,
      paymentMethod,
      totalAmountPaid,
    });

    const populatedSale = await Sale.findById(sale._id)
      .populate('customerId', 'customerNumber firstName lastName telephone')
      .populate('productId', 'productCode productName unitPrice quantitySold');

    res.status(201).json({ success: true, message: 'Sale recorded successfully', data: populatedSale });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all sales with search, filter & pagination
// @route   GET /api/sales
// @access  Private
const getSales = async (req, res, next) => {
  try {
    const { search, paymentMethod, startDate, endDate, page = 1, limit = 10 } = req.query;
    const query = {};

    if (search) {
      // Search by invoice number or customer name
      const customers = await Customer.find({
        $or: [
          { firstName: { $regex: search, $options: 'i' } },
          { lastName: { $regex: search, $options: 'i' } },
          { customerNumber: { $regex: search, $options: 'i' } },
        ],
      }).select('_id');

      query.$or = [
        { invoiceNumber: { $regex: search, $options: 'i' } },
        { customerId: { $in: customers.map((c) => c._id) } },
      ];
    }

    if (paymentMethod) {
      query.paymentMethod = paymentMethod;
    }

    if (startDate || endDate) {
      query.salesDate = {};
      if (startDate) query.salesDate.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.salesDate.$lte = end;
      }
    }

    const total = await Sale.countDocuments(query);
    const sales = await Sale.find(query)
      .populate('customerId', 'customerNumber firstName lastName telephone')
      .populate('productId', 'productCode productName unitPrice quantitySold')
      .sort({ salesDate: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({
      success: true,
      count: sales.length,
      total,
      pages: Math.ceil(total / limit),
      currentPage: Number(page),
      data: sales,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single sale
// @route   GET /api/sales/:id
// @access  Private
const getSale = async (req, res, next) => {
  try {
    const sale = await Sale.findById(req.params.id)
      .populate('customerId', 'customerNumber firstName lastName telephone address')
      .populate('productId', 'productCode productName unitPrice quantitySold');

    if (!sale) {
      return res.status(404).json({ success: false, message: 'Sale not found' });
    }

    res.json({ success: true, data: sale });
  } catch (error) {
    next(error);
  }
};

// @desc    Update sale
// @route   PUT /api/sales/:id
// @access  Private
const updateSale = async (req, res, next) => {
  try {
    const { invoiceNumber, customerId, productId, salesDate, paymentMethod, totalAmountPaid } = req.body;

    let sale = await Sale.findById(req.params.id);
    if (!sale) {
      return res.status(404).json({ success: false, message: 'Sale not found' });
    }

    // Check invoice uniqueness if changed
    if (invoiceNumber && invoiceNumber !== sale.invoiceNumber) {
      const existing = await Sale.findOne({ invoiceNumber });
      if (existing) {
        return res.status(400).json({ success: false, message: 'Invoice number already exists' });
      }
    }

    sale = await Sale.findByIdAndUpdate(
      req.params.id,
      { invoiceNumber, customerId, productId, salesDate, paymentMethod, totalAmountPaid },
      { new: true, runValidators: true }
    )
      .populate('customerId', 'customerNumber firstName lastName telephone')
      .populate('productId', 'productCode productName unitPrice quantitySold');

    res.json({ success: true, message: 'Sale updated successfully', data: sale });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete sale
// @route   DELETE /api/sales/:id
// @access  Private
const deleteSale = async (req, res, next) => {
  try {
    const sale = await Sale.findById(req.params.id);
    if (!sale) {
      return res.status(404).json({ success: false, message: 'Sale not found' });
    }

    await Sale.findByIdAndDelete(req.params.id);

    res.json({ success: true, message: 'Sale deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { addSale, getSales, getSale, updateSale, deleteSale };
