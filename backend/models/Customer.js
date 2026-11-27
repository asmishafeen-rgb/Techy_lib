const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema({
  customerId: { type: String, required: true, unique: true },
  name: { type: String, required: true, trim: true },
  mobile: { type: String, required: true, unique: true, trim: true, index: true },
  address: { type: String, default: '' },
  totalPurchaseAmount: { type: Number, default: 0, min: 0 },
  purchaseCount: { type: Number, default: 0, min: 0 }
}, { timestamps: true });

customerSchema.index({ name: 'text' });
module.exports = mongoose.model('Customer', customerSchema);
