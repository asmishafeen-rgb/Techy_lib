require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const Customer = require('./models/Customer');
const Product = require('./models/Product');
const Bill = require('./models/Bill');
const Sale = require('./models/Sale');
const Settings = require('./models/Settings');
const { nextId } = require('./utils/ids');

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '5mb' }));
app.use(morgan('dev'));

app.get('/api/dashboard', async (req, res, next) => {
  try {
    const startToday = new Date(); startToday.setHours(0, 0, 0, 0);
    const startMonth = new Date(); startMonth.setDate(1); startMonth.setHours(0, 0, 0, 0);
    const [today, month, billCount, customers, recent, lowStock, products] = await Promise.all([
      Bill.aggregate([{ $match: { status: 'Active', createdAt: { $gte: startToday } } }, { $group: { _id: null, sales: { $sum: '$grandTotal' }, count: { $sum: 1 } } }]),
      Bill.aggregate([{ $match: { status: 'Active', createdAt: { $gte: startMonth } } }, { $group: { _id: null, sales: { $sum: '$grandTotal' }, count: { $sum: 1 } } }]),
      Bill.countDocuments({ status: 'Active' }),
      Customer.countDocuments(),
      Bill.find({ status: 'Active' }).sort({ createdAt: -1 }).limit(6).lean(),
      Product.countDocuments({ $expr: { $lte: ['$stock', '$lowStockAt'] } }),
      Bill.aggregate([{ $match: { status: 'Active' } }, { $unwind: '$items' }, { $group: { _id: '$items.model', quantity: { $sum: '$items.quantity' } } }, { $sort: { quantity: -1 } }, { $limit: 6 }])
    ]);
    res.json({
      todaySales: today[0]?.sales || 0,
      todayBills: today[0]?.count || 0,
      monthSales: month[0]?.sales || 0,
      monthBills: month[0]?.count || 0,
      billCount, customers, lowStock, recent, popularModels: products
    });
  } catch (error) { next(error); }
});

app.get('/api/customers', async (req, res, next) => {
  try {
    const q = String(req.query.search || '').trim();
    const filter = q ? { $or: [{ name: new RegExp(q, 'i') }, { mobile: new RegExp(q, 'i') }] } : {};
    res.json(await Customer.find(filter).sort({ name: 1 }).lean());
  } catch (error) { next(error); }
});
app.post('/api/customers', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const mobile = String(req.body.mobile || '').trim();
    if (!name || !mobile) return res.status(400).json({ message: 'Customer name and mobile number are required' });
    const existing = await Customer.findOne({ mobile });
    if (existing) {
      existing.name = name;
      existing.address = String(req.body.address || '');
      await existing.save();
      return res.json(existing);
    }
    const customer = await Customer.create({ name, mobile, address: String(req.body.address || ''), customerId: nextId('CU') });
    res.status(201).json(customer);
  } catch (error) { next(error); }
});
app.put('/api/customers/:id', async (req, res, next) => {
  try { res.json(await Customer.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })); }
  catch (error) { next(error); }
});

app.get('/api/products', async (req, res, next) => {
  try {
    const q = String(req.query.search || '').trim();
    const category = String(req.query.category || '').trim();
    const filter = {};
    if (q) filter.$or = [{ modelName: new RegExp(q, 'i') }, { brand: new RegExp(q, 'i') }];
    if (category) filter.category = category;
    res.json(await Product.find(filter).sort({ brand: 1, modelName: 1 }).lean());
  } catch (error) { next(error); }
});
app.post('/api/products', async (req, res, next) => {
  try { res.status(201).json(await Product.create({ ...req.body, productId: nextId('PD') })); }
  catch (error) { next(error); }
});
app.put('/api/products/:id', async (req, res, next) => {
  try { res.json(await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })); }
  catch (error) { next(error); }
});
app.delete('/api/products/:id', async (req, res, next) => {
  try { await Product.findByIdAndDelete(req.params.id); res.status(204).end(); }
  catch (error) { next(error); }
});

app.get('/api/bills/next-number', async (req, res) => {
  const last = await Bill.findOne().sort({ createdAt: -1 }).lean();
  let number = 1001;
  if (last?.billNumber) number = parseInt(last.billNumber.replace(/\D/g, ''), 10) + 1 || 1001;
  res.json({ billNumber: `LF-${String(number).padStart(5, '0')}` });
});

app.get('/api/bills', async (req, res, next) => {
  try {
    const q = String(req.query.search || '').trim();
    const filter = q ? { $or: [{ billNumber: new RegExp(q, 'i') }, { customerMobile: new RegExp(q, 'i') }] } : {};
    if (req.query.paymentMethod) filter.paymentMethod = req.query.paymentMethod;
    if (req.query.from || req.query.to) {
      filter.createdAt = {};
      if (req.query.from) filter.createdAt.$gte = new Date(req.query.from);
      if (req.query.to) { const to = new Date(req.query.to); to.setHours(23, 59, 59, 999); filter.createdAt.$lte = to; }
    }
    res.json(await Bill.find(filter).populate('customer').sort({ createdAt: -1 }).lean());
  } catch (error) { next(error); }
});

app.post('/api/bills', async (req, res, next) => {
  const stockAdjustments = [];
  let savedBill = null;
  let savedSale = null;
  let customerUpdated = false;
  let customerId;
  let grandTotal = 0;
  try {
    const { items, additionalDiscount = 0, amountPaid = 0, paymentMethod = 'Cash' } = req.body;
    customerId = req.body.customerId;
    if (!customerId || !Array.isArray(items) || !items.length) throw Object.assign(new Error('Customer and at least one product are required'), { status: 400 });
    if (!Number.isFinite(Number(additionalDiscount)) || Number(additionalDiscount) < 0 ||
      !Number.isFinite(Number(amountPaid)) || Number(amountPaid) < 0) {
      throw Object.assign(new Error('Discount and payment amounts must be valid non-negative numbers'), { status: 400 });
    }
    const customer = await Customer.findById(customerId);
    if (!customer) throw Object.assign(new Error('Customer not found'), { status: 404 });

    const normalizedItems = [];
    let subtotal = 0;
    let totalDiscount = 0;
    for (const item of items) {
      const company = String(item.company || item.brand || '').trim();
      const model = String(item.model || item.modelName || '').trim();
      const size = String(item.size || '').trim();
      const sellingPrice = Number(item.sellingPrice);
      const mrp = Number(item.mrp);
      const quantity = Number(item.quantity);
      const discountPercent = Number(item.discountPercent || 0);
      if (!company || !model || !size ||
        !Number.isFinite(mrp) || mrp < 0 ||
        !Number.isFinite(sellingPrice) || sellingPrice < 0 ||
        !Number.isInteger(quantity) || quantity < 1 ||
        !Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) {
        throw Object.assign(new Error('Each product needs company, model, size, valid prices, discount, and quantity'), { status: 400 });
      }
      if (item.productId) {
        const product = await Product.findOneAndUpdate(
          { _id: item.productId, stock: { $gte: quantity } },
          { $inc: { stock: -quantity } },
          { new: true }
        );
        if (!product) {
          if (!await Product.exists({ _id: item.productId })) throw Object.assign(new Error('Product not found'), { status: 404 });
          throw Object.assign(new Error(`Insufficient stock for ${model}`), { status: 400 });
        }
        stockAdjustments.push({ productId: product._id, quantity });
      }
      const discountAmount = sellingPrice * discountPercent / 100;
      const finalUnitPrice = sellingPrice - discountAmount;
      const amount = finalUnitPrice * quantity;
      subtotal += sellingPrice * quantity;
      totalDiscount += discountAmount * quantity;
      normalizedItems.push({
        product: item.productId || undefined, company, model, size,
        mrp, sellingPrice, discountPercent,
        discountAmount: Number(discountAmount.toFixed(2)), finalUnitPrice: Number(finalUnitPrice.toFixed(2)),
        quantity, amount: Number(amount.toFixed(2))
      });
    }
    grandTotal = Number(Math.max(0, subtotal - totalDiscount - Number(additionalDiscount)).toFixed(2));
    const paid = Number(amountPaid);
    const balanceDue = Number(Math.max(0, grandTotal - paid).toFixed(2));
    const paymentStatus = paid >= grandTotal ? 'Paid' : paid > 0 ? 'Partially Paid' : 'Unpaid';

    const last = await Bill.findOne().sort({ createdAt: -1 });
    let number = 1001;
    if (last?.billNumber) number = parseInt(last.billNumber.replace(/\D/g, ''), 10) + 1 || 1001;
    const quotes = [
      'Every step deserves a little happiness!',
      'Thank you for making Liberty Footwear your choice.',
      'Walk confidently, shine effortlessly!',
      'Your next favourite pair is waiting for you.',
      'Happy feet, happy days!'
    ];
    savedBill = await Bill.create({
      billNumber: `LF-${String(number).padStart(5, '0')}`,
      customer: customer._id, customerName: customer.name, customerMobile: customer.mobile,
      items: normalizedItems, subtotal: Number(subtotal.toFixed(2)),
      totalDiscount: Number(totalDiscount.toFixed(2)), additionalDiscount: Number(additionalDiscount),
      grandTotal, amountPaid: paid, balanceDue, paymentMethod, paymentStatus,
      quote: quotes[Math.floor(Math.random() * quotes.length)]
    });
    savedSale = await Sale.create({
      bill: savedBill._id, billNumber: savedBill.billNumber, customer: customer._id,
      amount: grandTotal, discount: savedBill.totalDiscount + Number(additionalDiscount),
      paymentMethod, itemsSold: normalizedItems.reduce((sum, item) => sum + item.quantity, 0)
    });
    const updatedCustomer = await Customer.findByIdAndUpdate(customerId, {
      $inc: { totalPurchaseAmount: grandTotal, purchaseCount: 1 }
    }, { new: true });
    if (!updatedCustomer) throw Object.assign(new Error('Customer record disappeared while saving the bill'), { status: 409 });
    customerUpdated = true;
    res.status(201).json(savedBill);
  } catch (error) {
    const rollbackErrors = [];
    const compensate = async (label, operation) => {
      try { await operation(); }
      catch (rollbackError) { rollbackErrors.push({ label, message: rollbackError.message }); }
    };
    if (customerUpdated) await compensate('customer totals', () => Customer.findByIdAndUpdate(customerId, {
      $inc: { totalPurchaseAmount: -grandTotal, purchaseCount: -1 }
    }));
    if (savedSale) await compensate('sale status', () => Sale.findByIdAndUpdate(savedSale._id, { status: 'Cancelled' }));
    if (savedBill) await compensate('bill status', () => Bill.findByIdAndUpdate(savedBill._id, { status: 'Cancelled' }));
    for (const adjustment of stockAdjustments) {
      await compensate(`stock for ${adjustment.productId}`, () => Product.findByIdAndUpdate(
        adjustment.productId, { $inc: { stock: adjustment.quantity } }
      ));
    }
    if (rollbackErrors.length) console.error('Bill rollback was incomplete:', rollbackErrors);
    next(error);
  }
});

app.post('/api/bills/:id/cancel', async (req, res, next) => {
  const restoredStock = [];
  let customerAdjusted = false;
  let billUpdated = false;
  let bill;
  try {
    bill = await Bill.findById(req.params.id);
    if (!bill) throw Object.assign(new Error('Bill not found'), { status: 404 });
    if (bill.status !== 'Active') return res.json(bill);
    const status = req.body.status === 'Returned' ? 'Returned' : 'Cancelled';
    for (const item of bill.items) {
      if (item.product) {
        await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
        restoredStock.push({ productId: item.product, quantity: item.quantity });
      }
    }
    const customer = await Customer.findByIdAndUpdate(bill.customer, {
      $inc: { totalPurchaseAmount: -bill.grandTotal, purchaseCount: -1 }
    });
    customerAdjusted = Boolean(customer);
    bill.status = status;
    await bill.save();
    billUpdated = true;
    await Sale.updateMany({ bill: bill._id }, { status: 'Cancelled' });
    res.json(bill);
  } catch (error) {
    const rollbackErrors = [];
    const compensate = async (label, operation) => {
      try { await operation(); }
      catch (rollbackError) { rollbackErrors.push({ label, message: rollbackError.message }); }
    };
    if (billUpdated && bill) await compensate('bill status', () => Bill.findByIdAndUpdate(bill._id, { status: 'Active' }));
    if (customerAdjusted && bill) await compensate('customer totals', () => Customer.findByIdAndUpdate(bill.customer, {
      $inc: { totalPurchaseAmount: bill.grandTotal, purchaseCount: 1 }
    }));
    if (bill) await compensate('sale status', () => Sale.updateMany({ bill: bill._id }, { status: 'Active' }));
    for (const adjustment of restoredStock) {
      await compensate(`stock for ${adjustment.productId}`, () => Product.findByIdAndUpdate(
        adjustment.productId, { $inc: { stock: -adjustment.quantity } }
      ));
    }
    if (rollbackErrors.length) console.error('Bill cancellation rollback was incomplete:', rollbackErrors);
    next(error);
  }
});

app.get('/api/settings', async (req, res) => {
  res.json(await Settings.findOne() || { shopName: 'Liberty Footwear', address: '126, Palakkad Main Road, Near Gowri Krishna Bakers, Pollachi.' });
});
app.put('/api/settings', async (req, res, next) => {
  try {
    const editableFields = [
      'shopName', 'address', 'lowStockThreshold', 'festivalName',
      'offerTitle', 'offerDescription', 'offerDiscount', 'offerEndDate', 'offerActive'
    ];
    const updates = Object.fromEntries(editableFields
      .filter(field => req.body[field] !== undefined)
      .map(field => [field, req.body[field]]));
    res.json(await Settings.findOneAndUpdate({}, updates, {
      new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true
    }));
  } catch (error) { next(error); }
});

app.get('/api/reports/export/pdf', async (req, res) => {
  const PDFDocument = require('pdfkit');
  const doc = new PDFDocument({ margin: 40 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename=sales-report.pdf');
  doc.pipe(res);
  doc.fontSize(20).text('LIBERTY FOOTWEAR - SALES REPORT', { align: 'center' });
  doc.moveDown();
  const bills = await Bill.find({ status: 'Active' }).lean();
  const sales = bills.reduce((sum, bill) => sum + bill.grandTotal, 0);
  const discounts = bills.reduce((sum, bill) => sum + bill.totalDiscount + bill.additionalDiscount, 0);
  doc.fontSize(12).text(`Total sales: INR ${sales.toFixed(2)}`);
  doc.text(`Total discounts: INR ${discounts.toFixed(2)}`);
  doc.text(`Active bills: ${bills.length}`);
  doc.end();
});

app.get('/api/reports/export/excel', async (req, res) => {
  const ExcelJS = require('exceljs');
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Sales');
  sheet.columns = [
    { header: 'Bill Number', key: 'billNumber', width: 18 },
    { header: 'Date', key: 'date', width: 18 },
    { header: 'Customer', key: 'customerName', width: 24 },
    { header: 'Mobile', key: 'customerMobile', width: 16 },
    { header: 'Amount', key: 'grandTotal', width: 14 },
    { header: 'Payment', key: 'paymentMethod', width: 16 },
    { header: 'Status', key: 'paymentStatus', width: 18 }
  ];
  const bills = await Bill.find({ status: 'Active' }).sort({ createdAt: -1 }).lean();
  bills.forEach(bill => sheet.addRow({ ...bill, date: bill.createdAt }));
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=sales-report.xlsx');
  await workbook.xlsx.write(res);
  res.end();
});

app.post('/api/restore', async (req, res, next) => {
  try {
    const backup = req.body;
    if (!backup || !Array.isArray(backup.customers) || !Array.isArray(backup.products) || !Array.isArray(backup.bills)) {
      return res.status(400).json({ message: 'Invalid Liberty Footwear backup file' });
    }
    await Promise.all([
      Customer.deleteMany({}),
      Product.deleteMany({}),
      Bill.deleteMany({}),
      Sale.deleteMany({})
    ]);
    if (backup.customers.length) await Customer.insertMany(backup.customers);
    if (backup.products.length) await Product.insertMany(backup.products);
    if (backup.bills.length) await Bill.insertMany(backup.bills);
    if (Array.isArray(backup.sales) && backup.sales.length) await Sale.insertMany(backup.sales);
    res.json({ message: 'Backup restored successfully' });
  } catch (error) { next(error); }
});

app.get('/api/reports', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.from || req.query.to) {
      filter.createdAt = {};
      if (req.query.from) filter.createdAt.$gte = new Date(req.query.from);
      if (req.query.to) { const to = new Date(req.query.to); to.setHours(23, 59, 59, 999); filter.createdAt.$lte = to; }
    }
    filter.status = 'Active';
    const bills = await Bill.find(filter).lean();
    const sales = bills.reduce((sum, bill) => sum + bill.grandTotal, 0);
    const discounts = bills.reduce((sum, bill) => sum + bill.totalDiscount + bill.additionalDiscount, 0);
    const products = bills.reduce((sum, bill) => sum + bill.items.reduce((n, item) => n + item.quantity, 0), 0);
    const brands = {};
    const payments = {};
    bills.forEach(bill => {
      payments[bill.paymentMethod] = (payments[bill.paymentMethod] || 0) + bill.grandTotal;
      bill.items.forEach(item => { brands[item.company || 'Unknown'] = (brands[item.company || 'Unknown'] || 0) + item.quantity; });
    });
    res.json({ sales, discounts, products, brands: Object.entries(brands).map(([name, value]) => ({ name, value })).sort((a,b) => b.value-a.value), payments: Object.entries(payments).map(([name, value]) => ({ name, value })) });
  } catch (error) { next(error); }
});

app.get('/api/backup', async (req, res) => {
  const [customers, products, bills, sales] = await Promise.all([Customer.find().lean(), Product.find().lean(), Bill.find().lean(), Sale.find().lean()]);
  res.setHeader('Content-Disposition', 'attachment; filename=liberty-footwear-backup.json');
  res.json({ createdAt: new Date(), customers, products, bills, sales });
});

app.use((error, req, res, next) => {
  const status = error.status || (error.name === 'ValidationError' ? 400 : 500);
  res.status(status).json({ message: status === 500 ? 'An unexpected server error occurred' : error.message });
});

async function start() {
  await mongoose.connect(process.env.MONGODB_URI);
  await Settings.findOneAndUpdate({}, {}, { upsert: true, setDefaultsOnInsert: true });
  app.listen(process.env.PORT || 5000, '127.0.0.1', () => console.log(`Liberty Footwear API running locally on port ${process.env.PORT || 5000}`));
}

start().catch(error => { console.error('Unable to start server:', error.message); process.exit(1); });
