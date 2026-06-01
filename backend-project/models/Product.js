const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    productCode: {
      type: String,
      required: [true, 'Product code is required'],
      unique: true,
      trim: true,
      index: true,
    },
    productName: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    quantitySold: {
      type: Number,
      required: [true, 'Quantity sold is required'],
      min: [0, 'Quantity sold must be >= 0'],
      default: 0,
    },
    unitPrice: {
      type: Number,
      required: [true, 'Unit price is required'],
      min: [0.01, 'Unit price must be > 0'],
    },
  },
  { timestamps: true }
);

// Index for search performance
productSchema.index({ productName: 'text', productCode: 'text' });

module.exports = mongoose.model('Product', productSchema);
