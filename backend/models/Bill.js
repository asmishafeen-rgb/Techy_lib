const mongoose = require('mongoose');

const billItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  company: String,
  model: String,
  size: String,
  mrp: Number,
  sellingPrice: Number,
  discountPercent: { type: Number, default: 0 },
  discountAmount: Number,
  finalUnitPrice: Number,
  quantity: { type: Number, required: true, min: 1 },
  amount: Number
}, { _id: false });

const billSchema = new mongoose.Schema({
  billNumber: { type: String, required: true, unique: true, index: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  customerName: { type: String, required: true },
  customerMobile: { type: String, required: true, index: true },
  items: [billItemSchema],
  subtotal: Number,
  totalDiscount: Number,
  additionalDiscount: { type: Number, default: 0 },
  grandTotal: Number,
  amountPaid: Number,
  balanceDue: Number,
  paymentMethod: { type: String, enum: ['Cash', 'UPI', 'Debit Card', 'Credit Card', 'Other'], required: true },
  paymentStatus: { type: String, enum: ['Paid', 'Partially Paid', 'Unpaid'], required: true },
  status: { type: String, enum: ['Active', 'Cancelled', 'Returned'], default: 'Active' },
  quote: String
}, { timestamps: true });

billSchema.index({ createdAt: -1 });
module.exports = mongoose.model('Bill', billSchema);
