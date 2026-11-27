const mongoose = require('mongoose');
const settingsSchema = new mongoose.Schema({
  shopName: { type: String, default: 'Liberty Footwear' },
  address: { type: String, default: '126, Palakkad Main Road, Near Gowri Krishna Bakers, Pollachi.' },
  lowStockThreshold: { type: Number, default: 5 },
  festivalName: { type: String, default: 'Festive season' },
  offerTitle: { type: String, default: 'Festive Big Sale' },
  offerDescription: { type: String, default: 'Celebrate with special prices on selected footwear.' },
  offerDiscount: { type: Number, default: 25, min: 0, max: 100 },
  offerEndDate: { type: String, default: '' },
  offerActive: { type: Boolean, default: true }
}, { timestamps: true });
module.exports = mongoose.model('Settings', settingsSchema);
