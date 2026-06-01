const Customer = require('../models/Customer');

// @desc    Add new customer
// @route   POST /api/customers
// @access  Private
const addCustomer = async (req, res, next) => {
  try {
    const { customerNumber, firstName, lastName, telephone, address } = req.body;

    const existing = await Customer.findOne({ customerNumber });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Customer number already exists' });
    }

    const customer = await Customer.create({ customerNumber, firstName, lastName, telephone, address });

    res.status(201).json({ success: true, message: 'Customer added successfully', data: customer });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all customers with search & pagination
// @route   GET /api/customers
// @access  Private
const getCustomers = async (req, res, next) => {
  try {
    const { search, page = 1, limit = 10 } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { customerNumber: { $regex: search, $options: 'i' } },
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { telephone: { $regex: search, $options: 'i' } },
      ];
    }

    const total = await Customer.countDocuments(query);
    const customers = await Customer.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({
      success: true,
      count: customers.length,
      total,
      pages: Math.ceil(total / limit),
      currentPage: Number(page),
      data: customers,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single customer
// @route   GET /api/customers/:id
// @access  Private
const getCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }
    res.json({ success: true, data: customer });
  } catch (error) {
    next(error);
  }
};

module.exports = { addCustomer, getCustomers, getCustomer };
