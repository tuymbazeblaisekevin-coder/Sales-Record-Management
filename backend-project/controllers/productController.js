const Product = require('../models/Product');

// @desc    Add new product
// @route   POST /api/products
// @access  Private
const addProduct = async (req, res, next) => {
  try {
    const { productCode, productName, quantitySold, unitPrice } = req.body;

    const existing = await Product.findOne({ productCode });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Product code already exists' });
    }

    const product = await Product.create({ productCode, productName, quantitySold, unitPrice });

    res.status(201).json({ success: true, message: 'Product added successfully', data: product });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all products with search & pagination
// @route   GET /api/products
// @access  Private
const getProducts = async (req, res, next) => {
  try {
    const { search, page = 1, limit = 10 } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { productCode: { $regex: search, $options: 'i' } },
        { productName: { $regex: search, $options: 'i' } },
      ];
    }

    const total = await Product.countDocuments(query);
    const products = await Product.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({
      success: true,
      count: products.length,
      total,
      pages: Math.ceil(total / limit),
      currentPage: Number(page),
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single product
// @route   GET /api/products/:id
// @access  Private
const getProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    res.json({ success: true, data: product });
  } catch (error) {
    next(error);
  }
};

module.exports = { addProduct, getProducts, getProduct };
