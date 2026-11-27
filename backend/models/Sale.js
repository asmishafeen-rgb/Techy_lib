const mongoose = require('mongoose');

const saleSchema = new mongoose.Schema({
  bill: { type: mongoose.Schema.Types.ObjectId, ref: 'Bill', required: true },
  billNumber: { type: String, required: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' },
  amount: { type: Number, required: true },
  discount: { type: Number, default: 0 },
  paymentMethod: String,
  itemsSold: { type: Number, default: 0 },
  status: { type: String, enum: ['Active', 'Cancelled'], default: 'Active' }
}, { timestamps: true });

module.exports = mongoose.model('Sale', saleSchema);
