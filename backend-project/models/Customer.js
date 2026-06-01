const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema(
  {
    customerNumber: {
      type: String,
      required: [true, 'Customer number is required'],
      unique: true,
      trim: true,
      index: true,
    },
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true,
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true,
    },
    telephone: {
      type: String,
      required: [true, 'Telephone is required'],
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

// Index for search performance
customerSchema.index({ firstName: 'text', lastName: 'text', customerNumber: 'text' });

module.exports = mongoose.model('Customer', customerSchema);
