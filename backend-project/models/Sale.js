const mongoose = require('mongoose');

const saleSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: [true, 'Invoice number is required'],
      unique: true,
      trim: true,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer is required'],
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product is required'],
    },
    salesDate: {
      type: Date,
      required: [true, 'Sales date is required'],
      index: true,
    },
    paymentMethod: {
      type: String,
      required: [true, 'Payment method is required'],
      enum: ['Cash', 'Credit Card', 'Debit Card', 'Mobile Money', 'Bank Transfer', 'Cheque'],
    },
    totalAmountPaid: {
      type: Number,
      required: [true, 'Total amount paid is required'],
      min: [0.01, 'Total amount paid must be > 0'],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Sale', saleSchema);
