const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  productId: { type: String, required: true, unique: true },
  modelName: { type: String, required: true, trim: true },
  brand: { type: String, required: true, trim: true, index: true },
  category: { type: String, required: true, trim: true },
  size: { type: String, required: true },
  mrp: { type: Number, required: true, min: 0 },
  sellingPrice: { type: Number, required: true, min: 0 },
  stock: { type: Number, required: true, min: 0, default: 0 },
  description: { type: String, default: '' },
  imageUrl: { type: String, default: '' },
  lowStockAt: { type: Number, default: 5, min: 0 }
}, { timestamps: true });

productSchema.index({ modelName: 'text', brand: 'text' });
module.exports = mongoose.model('Product', productSchema);
