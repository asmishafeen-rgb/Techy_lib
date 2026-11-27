import { BrowserRouter, Navigate, Route, Routes, useNavigate, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { LayoutDashboard, Users, Package, ReceiptText, BarChart3, Settings, Plus, Search, Printer, Download, X, Menu, ShoppingBag, IndianRupee, CreditCard, CheckCircle2 } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis } from 'recharts';
import api from './services/api';
import './App.css';

const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(value || 0));

function Layout({children}) {
  const [open,setOpen]=useState(false); const navigate=useNavigate(); const location=useLocation();
  const nav=[['/dashboard',LayoutDashboard,'Dashboard'],['/customers',Users,'Customers'],['/products',Package,'Products'],['/billing',ReceiptText,'Create Bill'],['/bills',ShoppingBag,'Bill History'],['/reports',BarChart3,'Reports'],['/settings',Settings,'Settings']];
  return <div className="app-shell"><aside className={open?'sidebar open':'sidebar'}><button className="sidebar-close" onClick={()=>setOpen(false)}><X/></button><div className="sidebar-brand"><div className="brand-mark small">LF</div><div><strong>LIBERTY</strong><span>FOOTWEAR</span></div></div><nav>{nav.map(([path,Icon,label])=><button key={path} onClick={()=>{navigate(path);setOpen(false)}} className={location.pathname===path?'active':''}><Icon size={19}/>{label}</button>)}</nav></aside><main><header className="topbar"><button className="menu-btn" onClick={()=>setOpen(true)}><Menu/></button><div><span>Local shop system</span><strong>Liberty Footwear</strong></div></header><div className="content">{children}</div></main></div>;
}

function Dashboard(){
 const navigate=useNavigate();const [data,setData]=useState(null);const [settings,setSettings]=useState({});
 useEffect(()=>{api.get('/dashboard').then(r=>setData(r.data));api.get('/settings').then(r=>setSettings(r.data)).catch(()=>{})},[]);
 if(!data)return <div className="loading">Loading dashboard...</div>;
 const cards=[['Today sales',money(data.todaySales),'Today',IndianRupee],['This month',money(data.monthSales),`${data.monthBills} bills`,BarChart3],['Total bills',data.billCount,'All time',ReceiptText],['Customers',data.customers,'Registered',Users]];
 const trend=[{name:'Mon',sales:4200},{name:'Tue',sales:6800},{name:'Wed',sales:5400},{name:'Thu',sales:8200},{name:'Fri',sales:7600},{name:'Sat',sales:9300},{name:'Sun',sales:6100}];
 const actions=[['/billing',Plus,'Create New Bill'],['/customers',Users,'Customers'],['/products',Package,'Manage Products'],['/bills',ReceiptText,'Bill History'],['/reports',BarChart3,'Sales Reports'],['/settings',Settings,'Settings']];
 const samples=[
  {brand:'Liberty Select',model:'Everyday Sandal',category:'Sandals',mrp:1599,image:'/products/sample-sandal.svg'},
  {brand:'Liberty Active',model:'Street Runner',category:'Sneakers',mrp:2499,image:'/products/sample-sneaker.svg'},
  {brand:'Liberty Classic',model:'Comfort Flats',category:'Flats',mrp:1199,image:'/products/sample-flats.svg'}
 ];
 const offerActive=settings.offerActive!==false;
 const discount=offerActive?Number(settings.offerDiscount??25):0;
 return <>
  <div className="page-heading"><div><span className="eyebrow">SHOP OVERVIEW</span><h1>Dashboard</h1></div><button className="primary-btn" onClick={()=>navigate('/billing')}><Plus size={18}/>New bill</button></div>
  <div className="stat-grid">{cards.map(([title,value,note,Icon])=><div className="stat-card" key={title}><div className="stat-icon"><Icon/></div><div><p>{title}</p><h2>{value}</h2><span>{note}</span></div></div>)}</div>
  {offerActive&&<section className="festive-banner"><div className="festive-copy"><span>{settings.festivalName||'Festive season'}</span><h2>{settings.offerTitle||'Festive Big Sale'}</h2><p>{settings.offerDescription||'Celebrate with special prices on selected footwear.'}{settings.offerEndDate&&<><br/>Offer ends {new Date(`${settings.offerEndDate}T00:00:00`).toLocaleDateString('en-IN')}</>}</p><button className="light-btn" onClick={()=>navigate('/products')}>Explore products</button></div><div className="festive-discount"><strong>{discount}%</strong><span>OFF</span></div></section>}
  <div className="sample-heading"><div><span className="eyebrow">SEASONAL PICKS</span><h2>Festive sale inspiration</h2></div><small>Sample visuals and prices only — not added to inventory</small></div>
  <div className="sample-product-grid">{samples.map(item=><article className="sample-product" key={item.model}><img src={item.image} alt={`${item.brand} ${item.model}`} loading="lazy"/><div><span>{item.brand} · {item.category}</span><h3>{item.model}</h3><div className="sample-price">{discount>0&&<del>{money(item.mrp)}</del>}<strong>{money(item.mrp*(1-discount/100))}</strong>{discount>0&&<b>{discount}% OFF</b>}</div></div></article>)}</div>
  <div className="dashboard-grid"><section className="panel chart-panel"><div className="panel-head"><div><p>Sales overview</p><h3>Weekly revenue</h3></div><span className="badge">This week</span></div><div className="chart"><ResponsiveContainer><AreaChart data={trend}><defs><linearGradient id="sales" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#e85d38" stopOpacity={0.35}/><stop offset="95%" stopColor="#e85d38" stopOpacity={0}/></linearGradient></defs><XAxis dataKey="name" axisLine={false} tickLine={false}/><YAxis axisLine={false} tickLine={false}/><Tooltip/><Area type="monotone" dataKey="sales" stroke="#df5a38" fill="url(#sales)" strokeWidth={3}/></AreaChart></ResponsiveContainer></div></section><section className="panel quick-panel"><div className="panel-head"><div><p>Shortcuts</p><h3>Quick actions</h3></div></div><div className="quick-grid">{actions.map(([path,Icon,label])=><button key={label} onClick={()=>navigate(path)}><span><Icon/></span>{label}</button>)}</div></section></div>
  <div className="dashboard-grid lower"><section className="panel"><div className="panel-head"><div><p>Recent transactions</p><h3>Latest bills</h3></div></div><table><thead><tr><th>Bill</th><th>Customer</th><th>Amount</th><th>Status</th></tr></thead><tbody>{data.recent.map(bill=><tr key={bill._id}><td>{bill.billNumber}</td><td>{bill.customerName}</td><td>{money(bill.grandTotal)}</td><td><span className="status paid">{bill.paymentStatus}</span></td></tr>)}</tbody></table></section><section className="panel"><div className="panel-head"><div><p>Best sellers</p><h3>Popular models</h3></div></div>{data.popularModels.map((p,i)=><div className="popular-row" key={p._id}><span>{i+1}</span><strong>{p._id}</strong><em>{p.quantity} sold</em></div>)}</section></div>
 </>;
}

function Customers(){
 const [rows,setRows]=useState([]);const [search,setSearch]=useState('');const [form,setForm]=useState({name:'',mobile:'',address:''});const [open,setOpen]=useState(false);
 const load=()=>api.get('/customers',{params:{search}}).then(r=>setRows(r.data));useEffect(load,[search]);
 const submit=async e=>{e.preventDefault();await api.post('/customers',form);setOpen(false);setForm({name:'',mobile:'',address:''});load()};
 return <><div className="page-heading"><div><span className="eyebrow">CUSTOMER DIRECTORY</span><h1>Customers</h1></div><button className="primary-btn" onClick={()=>setOpen(true)}><Plus size={18}/>Add customer</button></div><div className="toolbar"><div className="searchbox"><Search/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name or mobile number"/></div></div><section className="panel"><table><thead><tr><th>Customer ID</th><th>Name</th><th>Mobile</th><th>Purchases</th><th>Total spent</th></tr></thead><tbody>{rows.map(c=><tr key={c._id}><td>{c.customerId}</td><td><strong>{c.name}</strong></td><td>{c.mobile}</td><td>{c.purchaseCount}</td><td>{money(c.totalPurchaseAmount)}</td></tr>)}</tbody></table>{!rows.length&&<div className="empty">No customers found.</div>}</section>{open&&<div className="modal-backdrop"><form className="modal" onSubmit={submit}><div className="modal-head"><h3>Add customer</h3><button type="button" onClick={()=>setOpen(false)}><X/></button></div><label>Customer name<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/></label><label>Mobile number<input value={form.mobile} onChange={e=>setForm({...form,mobile:e.target.value})} required/></label><label>Address<textarea value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label><button className="primary-btn">Save customer</button></form></div>}</>;
}

function Products(){
 const [rows,setRows]=useState([]);const [search,setSearch]=useState('');const [open,setOpen]=useState(false);const blank={modelName:'',brand:'',category:'Shoes',size:'',mrp:'',sellingPrice:'',stock:'',description:'',imageUrl:''};const [form,setForm]=useState(blank);
 const load=()=>api.get('/products',{params:{search}}).then(r=>setRows(r.data));useEffect(load,[search]);
 const submit=async e=>{e.preventDefault();await api.post('/products',form);setOpen(false);setForm(blank);load()};
 return <><div className="page-heading"><div><span className="eyebrow">INVENTORY</span><h1>Footwear products</h1></div><button className="primary-btn" onClick={()=>setOpen(true)}><Plus size={18}/>Add product</button></div><div className="toolbar"><div className="searchbox"><Search/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search brand or model"/></div></div><section className="panel"><table><thead><tr><th>Product</th><th>Brand</th><th>Category</th><th>Size</th><th>Selling price</th><th>Stock</th></tr></thead><tbody>{rows.map(p=><tr key={p._id}><td><div className="product-cell"><img src={p.imageUrl||'/products/sample-sneaker.svg'} alt={`${p.brand} ${p.modelName}`} onError={e=>e.currentTarget.remove()}/><div><strong>{p.modelName}</strong><small>{p.productId}</small></div></div></td><td>{p.brand}</td><td>{p.category}</td><td>{p.size}</td><td>{money(p.sellingPrice)}</td><td><span className={p.stock<=p.lowStockAt?'stock low':'stock'}>{p.stock} pcs</span></td></tr>)}</tbody></table>{!rows.length&&<div className="empty">No products found. Add a product with a photo to see it here.</div>}</section>{open&&<div className="modal-backdrop"><form className="modal wide" onSubmit={submit}><div className="modal-head"><h3>Add footwear product</h3><button type="button" onClick={()=>setOpen(false)}><X/></button></div><div className="form-grid"><label>Model name<input value={form.modelName} onChange={e=>setForm({...form,modelName:e.target.value})} required/></label><label>Brand<input value={form.brand} onChange={e=>setForm({...form,brand:e.target.value})} required/></label><label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}><option>Shoes</option><option>Slippers</option><option>Sandals</option><option>Heels</option><option>Flats</option><option>Sneakers</option></select></label><label>Size<input value={form.size} onChange={e=>setForm({...form,size:e.target.value})} required/></label><label>MRP<input type="number" min="0" step="0.01" value={form.mrp} onChange={e=>setForm({...form,mrp:e.target.value})} required/></label><label>Selling price<input type="number" min="0" step="0.01" value={form.sellingPrice} onChange={e=>setForm({...form,sellingPrice:e.target.value})} required/></label><label>Stock quantity<input type="number" min="0" step="1" value={form.stock} onChange={e=>setForm({...form,stock:e.target.value})} required/></label><label>Product image URL (optional)<input type="url" value={form.imageUrl} onChange={e=>setForm({...form,imageUrl:e.target.value})} placeholder="https://..."/></label></div><button className="primary-btn">Save product</button></form></div>}</>;
}

function Invoice({bill}) {
 return <div className="invoice"><div className="invoice-header"><h1>Liberty Footwear</h1><p>126, Palakkad Main Road<br/>Near Gowri Krishna Bakers, Pollachi.</p></div><div className="invoice-meta"><div><strong>Bill {bill.billNumber}</strong><p>{new Date(bill.createdAt||Date.now()).toLocaleString('en-IN')}</p></div><div><strong>Customer</strong><p>{bill.customerName}<br/>{bill.customerMobile}</p></div></div><table><thead><tr><th>Item</th><th>Qty</th><th>Disc.</th><th>Amount</th></tr></thead><tbody>{bill.items.map((it,i)=><tr key={i}><td><strong>{it.company}</strong><br/>{it.model} · Size {it.size}<br/><small>{money(it.finalUnitPrice)} × {it.quantity}</small></td><td>{it.quantity}</td><td>{it.discountPercent}%<br/><small>-{money(it.discountAmount*it.quantity)}</small></td><td>{money(it.amount)}</td></tr>)}</tbody></table><div className="invoice-totals"><div><span>Subtotal</span><strong>{money(bill.subtotal)}</strong></div><div><span>Total discount</span><strong>{money(bill.totalDiscount+bill.additionalDiscount)}</strong></div><div className="invoice-grand"><span>Grand total</span><strong>{money(bill.grandTotal)}</strong></div><div><span>Payment</span><strong>{bill.paymentMethod}</strong></div><div><span>Status</span><strong>{bill.paymentStatus}</strong></div></div><blockquote>{bill.quote}</blockquote><footer><strong>LIBERTY FOOTWEAR</strong><p>126, Palakkad Main Road, Pollachi</p><span>Thank you for shopping with us!</span></footer></div>;
}

function Billing(){
 const [customerForm,setCustomerForm]=useState({name:'',mobile:'',address:''});
 const [items,setItems]=useState([]);
 const [additional,setAdditional]=useState(0);
 const [paid,setPaid]=useState(0);
 const [payment,setPayment]=useState('Cash');
 const [confirm,setConfirm]=useState(false);
 const [saved,setSaved]=useState(null);
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState('');
 const addItem=()=>setItems(current=>[...current,{company:'',model:'',size:'',mrp:'',sellingPrice:'',discountPercent:0,quantity:1}]);
 const update=(index,key,value)=>setItems(current=>current.map((item,i)=>i===index?{...item,[key]:value}:item));
 const removeItem=index=>setItems(current=>current.filter((_,i)=>i!==index));
 const subtotal=items.reduce((sum,item)=>sum+Number(item.sellingPrice||0)*Number(item.quantity||0),0);
 const itemDiscount=items.reduce((sum,item)=>sum+(Number(item.sellingPrice||0)*Number(item.discountPercent||0)/100)*Number(item.quantity||0),0);
 const grand=Math.max(0,subtotal-itemDiscount-Number(additional||0));
 const balance=Math.max(0,grand-Number(paid||0));
 const status=Number(paid)>=grand?'Paid':Number(paid)>0?'Partially Paid':'Unpaid';
 const validItems=items.length>0&&items.every(item=>
  item.company.trim()&&item.model.trim()&&item.size.trim()&&
  Number.isFinite(Number(item.mrp))&&Number(item.mrp)>=0&&
  Number.isFinite(Number(item.sellingPrice))&&Number(item.sellingPrice)>=0&&
  Number.isFinite(Number(item.discountPercent))&&Number(item.discountPercent)>=0&&Number(item.discountPercent)<=100&&
  Number.isInteger(Number(item.quantity))&&Number(item.quantity)>0
 );
 const confirmBill=async()=>{
  setError('');
  if(!customerForm.name.trim()||!customerForm.mobile.trim()||!validItems){setError('Enter the customer name and mobile number, then complete every product row.');return}
  setSaving(true);
  try{
   const customerResponse=await api.post('/customers',customerForm);
   const billResponse=await api.post('/bills',{customerId:customerResponse.data._id,items,additionalDiscount:Number(additional),amountPaid:Number(paid),paymentMethod:payment});
   setSaved(billResponse.data);
   setConfirm(false);
  }catch(err){setError(err.response?.data?.message||'Unable to save the bill. Please check the entered details and try again.')}
  finally{setSaving(false)}
 };
 if(saved)return <div className="bill-print-area"><div className="success-actions"><CheckCircle2/><div><h2>Bill {saved.billNumber} generated</h2><p>{money(saved.grandTotal)} · {saved.paymentStatus}</p></div><button className="secondary-btn" onClick={()=>window.location.assign('/bills')}>Save without printing</button><button className="primary-btn" onClick={()=>window.print()}><Printer/>Print bill</button></div><Invoice bill={saved}/></div>;
 return <>
  <div className="page-heading"><div><span className="eyebrow">POINT OF SALE</span><h1>Create new bill</h1></div><div className="live-badge">Manual billing</div></div>
  <div className="billing-grid">
   <section className="billing-main">
    <div className="billing-section">
     <div className="section-title"><span>1</span><strong>Customer details</strong></div>
     <div className="manual-customer form-grid">
      <label>Customer name<input value={customerForm.name} onChange={e=>setCustomerForm({...customerForm,name:e.target.value})} required/></label>
      <label>Mobile number<input type="tel" value={customerForm.mobile} onChange={e=>setCustomerForm({...customerForm,mobile:e.target.value})} required/></label>
      <label className="customer-address">Address (optional)<input value={customerForm.address} onChange={e=>setCustomerForm({...customerForm,address:e.target.value})}/></label>
     </div>
    </div>
    <div className="billing-section">
     <div className="section-title"><span>2</span><strong>Enter product details</strong><button className="secondary-btn" onClick={addItem}><Plus/>Add product row</button></div>
     <div className="bill-table-wrap"><table className="bill-table manual-bill-table">
      <thead><tr><th>#</th><th>Company</th><th>Model</th><th>Size</th><th>MRP</th><th>Selling price</th><th>Discount %</th><th>Quantity</th><th>Amount</th><th></th></tr></thead>
      <tbody>{items.map((item,index)=>{
       const finalUnit=Number(item.sellingPrice||0)*(1-Number(item.discountPercent||0)/100);
       return <tr key={index}>
        <td>{index+1}</td>
        <td><input aria-label={`Company for row ${index+1}`} value={item.company} onChange={e=>update(index,'company',e.target.value)} required/></td>
        <td><input aria-label={`Model for row ${index+1}`} value={item.model} onChange={e=>update(index,'model',e.target.value)} required/></td>
        <td><input aria-label={`Size for row ${index+1}`} value={item.size} onChange={e=>update(index,'size',e.target.value)} required/></td>
        <td><input aria-label={`MRP for row ${index+1}`} type="number" min="0" step="0.01" value={item.mrp} onChange={e=>update(index,'mrp',e.target.value)} required/></td>
        <td><input aria-label={`Selling price for row ${index+1}`} type="number" min="0" step="0.01" value={item.sellingPrice} onChange={e=>update(index,'sellingPrice',e.target.value)} required/></td>
        <td><input aria-label={`Discount for row ${index+1}`} type="number" min="0" max="100" step="0.01" value={item.discountPercent} onChange={e=>update(index,'discountPercent',e.target.value)}/></td>
        <td><input aria-label={`Quantity for row ${index+1}`} type="number" min="1" step="1" value={item.quantity} onChange={e=>update(index,'quantity',e.target.value)} required/></td>
        <td><strong>{money(finalUnit*Number(item.quantity||0))}</strong></td>
        <td><button type="button" className="icon-danger" aria-label={`Remove product row ${index+1}`} onClick={()=>removeItem(index)}><X/></button></td>
       </tr>
      })}</tbody>
     </table>{!items.length&&<div className="empty">Add a product row, then enter its company, model, size, MRP, price, and quantity.</div>}</div>
    </div>
   </section>
   <aside className="payment-card">
    <h3>Payment summary</h3>
    <div className="summary-row"><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
    <div className="summary-row"><span>Item discount</span><strong>- {money(itemDiscount)}</strong></div>
    <label>Additional discount (₹)<input type="number" min="0" step="0.01" value={additional} onChange={e=>setAdditional(e.target.value)}/></label>
    <div className="grand-total"><span>Grand total</span><strong>{money(grand)}</strong></div>
    <label>Amount received<input type="number" min="0" step="0.01" value={paid} onChange={e=>setPaid(e.target.value)}/></label>
    <label>Payment method<select value={payment} onChange={e=>setPayment(e.target.value)}><option>Cash</option><option>UPI</option><option>Debit Card</option><option>Credit Card</option><option>Other</option></select></label>
    <div className="summary-row"><span>Balance due</span><strong>{money(balance)}</strong></div>
    <div className="payment-status">{status}</div>
    {error&&<div className="alert error">{error}</div>}
    <button className="primary-btn generate" disabled={!customerForm.name.trim()||!customerForm.mobile.trim()||!validItems||saving} onClick={()=>setConfirm(true)}>Confirm payment & generate bill</button>
   </aside>
  </div>
  {confirm&&<div className="modal-backdrop"><div className="modal payment-confirm"><div className="modal-head"><h3>Confirm payment</h3><button onClick={()=>setConfirm(false)}><X/></button></div><div className="confirm-amount">{money(grand)}<span>{payment}</span></div><div className="summary-row"><span>Customer</span><strong>{customerForm.name} · {customerForm.mobile}</strong></div><div className="summary-row"><span>Amount received</span><strong>{money(paid)}</strong></div><div className="summary-row"><span>Balance</span><strong>{money(balance)}</strong></div>{error&&<div className="alert error">{error}</div>}<button className="primary-btn" disabled={saving} onClick={confirmBill}>{saving?'Saving bill...':'CONFIRM PAYMENT & GENERATE BILL'}</button></div></div>}
 </>;
}

function Bills(){
 const [rows,setRows]=useState([]);const [search,setSearch]=useState('');const [selected,setSelected]=useState(null);const load=()=>api.get('/bills',{params:{search}}).then(r=>setRows(r.data));useEffect(load,[search]);
 const download=async()=>{const r=await api.get('/backup',{responseType:'blob'});const url=URL.createObjectURL(r.data);const a=document.createElement('a');a.href=url;a.download='liberty-footwear-backup.json';a.click()};
 return <><div className="page-heading"><div><span className="eyebrow">TRANSACTIONS</span><h1>Bill history</h1></div><button className="secondary-btn" onClick={download}><Download/>Export backup</button></div><div className="toolbar"><div className="searchbox"><Search/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search bill number or mobile"/></div></div><section className="panel"><table><thead><tr><th>Bill number</th><th>Customer</th><th>Date</th><th>Amount</th><th>Payment</th><th>Status</th><th></th></tr></thead><tbody>{rows.map(b=><tr key={b._id}><td><strong>{b.billNumber}</strong></td><td>{b.customerName}<br/><small>{b.customerMobile}</small></td><td>{new Date(b.createdAt).toLocaleDateString('en-IN')}</td><td>{money(b.grandTotal)}</td><td>{b.paymentMethod}</td><td><span className="status paid">{b.paymentStatus}</span></td><td><button className="table-action" onClick={()=>setSelected(b)}><Printer/></button></td></tr>)}</tbody></table>{!rows.length&&<div className="empty">No bills found.</div>}</section>{selected&&<div className="modal-backdrop"><div className="modal bill-preview"><div className="modal-head"><h3>Bill preview</h3><button onClick={()=>setSelected(null)}><X/></button></div><Invoice bill={selected}/><button className="primary-btn" onClick={()=>window.print()}><Printer/>Print bill</button></div></div>}</>;
}

function Reports(){
 const [data,setData]=useState(null);useEffect(()=>api.get('/reports').then(r=>setData(r.data)),[]);if(!data)return <div className="loading">Loading reports...</div>;const colors=['#e85d38','#f4a261','#7a2638','#e9c46a','#2a9d8f'];
 return <><div className="page-heading"><div><span className="eyebrow">ANALYTICS</span><h1>Sales reports</h1></div></div><div className="stat-grid three"><div className="stat-card"><div className="stat-icon"><IndianRupee/></div><div><p>Total sales</p><h2>{money(data.sales)}</h2></div></div><div className="stat-card"><div className="stat-icon"><CreditCard/></div><div><p>Total discounts</p><h2>{money(data.discounts)}</h2></div></div><div className="stat-card"><div className="stat-icon"><Package/></div><div><p>Products sold</p><h2>{data.products}</h2></div></div></div><div className="dashboard-grid"><section className="panel"><div className="panel-head"><h3>Popular brands</h3></div><div className="chart"><ResponsiveContainer><BarChart data={data.brands}><XAxis dataKey="name"/><YAxis/><Tooltip/><Bar dataKey="value" fill="#e85d38" radius={[8,8,0,0]}/></BarChart></ResponsiveContainer></div></section><section className="panel"><div className="panel-head"><h3>Payment methods</h3></div><div className="chart pie"><ResponsiveContainer><PieChart><Pie data={data.payments} dataKey="value" nameKey="name" innerRadius={55} outerRadius={82}>{data.payments.map((_,i)=><Cell key={i} fill={colors[i%colors.length]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer></div></section></div></>;
}

function SettingsPage(){
 const [form,setForm]=useState({shopName:'Liberty Footwear',address:'',festivalName:'Festive season',offerTitle:'Festive Big Sale',offerDescription:'Celebrate with special prices on selected footwear.',offerDiscount:25,offerEndDate:'',offerActive:true});
 const [saving,setSaving]=useState(false);const [message,setMessage]=useState('');
 useEffect(()=>{api.get('/settings').then(r=>setForm(current=>({...current,...r.data}))).catch(()=>setMessage('Could not load settings. Check the backend connection.'))},[]);
 const save=async e=>{e.preventDefault();setSaving(true);setMessage('');try{const {data}=await api.put('/settings',form);setForm(current=>({...current,...data}));setMessage('Settings saved successfully.')}catch(err){setMessage(err.response?.data?.message||'Unable to save settings.')}finally{setSaving(false)}};
 return <><div className="page-heading"><div><span className="eyebrow">CONFIGURATION</span><h1>Settings & festive offers</h1></div></div><section className="panel settings-panel"><form onSubmit={save}><h3>Shop details</h3><label>Shop name<input value={form.shopName||''} onChange={e=>setForm({...form,shopName:e.target.value})} required/></label><label>Shop address<textarea value={form.address||''} onChange={e=>setForm({...form,address:e.target.value})}/></label><div className="settings-divider"/><div className="settings-offer-heading"><div><span className="eyebrow">PROMOTIONS</span><h3>Festive sale banner</h3></div><label className="toggle-label"><input type="checkbox" checked={Boolean(form.offerActive)} onChange={e=>setForm({...form,offerActive:e.target.checked})}/>Show offer on dashboard</label></div><label>Festival / occasion<input value={form.festivalName||''} onChange={e=>setForm({...form,festivalName:e.target.value})} placeholder="e.g. Diwali celebration"/></label><label>Offer title<input value={form.offerTitle||''} onChange={e=>setForm({...form,offerTitle:e.target.value})} placeholder="Festive Big Sale"/></label><label>Offer message<textarea value={form.offerDescription||''} onChange={e=>setForm({...form,offerDescription:e.target.value})} placeholder="Describe the promotion"/></label><div className="form-grid"><label>Offer discount (%)<input type="number" min="0" max="100" value={form.offerDiscount??0} onChange={e=>setForm({...form,offerDiscount:e.target.value})}/></label><label>Offer end date<input type="date" value={form.offerEndDate||''} onChange={e=>setForm({...form,offerEndDate:e.target.value})}/></label></div>{message&&<div className={message.startsWith('Settings saved')?'alert success':'alert error'}>{message}</div>}<button className="primary-btn" disabled={saving}>{saving?'Saving...':'Save settings'}</button></form></section></>;
}

export default function App(){
 return <BrowserRouter><Layout><Routes><Route path="/" element={<Navigate to="/billing"/>}/><Route path="/dashboard" element={<Dashboard/>}/><Route path="/customers" element={<Customers/>}/><Route path="/products" element={<Products/>}/><Route path="/billing" element={<Billing/>}/><Route path="/bills" element={<Bills/>}/><Route path="/reports" element={<Reports/>}/><Route path="/settings" element={<SettingsPage/>}/><Route path="*" element={<Navigate to="/billing"/>}/></Routes></Layout></BrowserRouter>;
}
