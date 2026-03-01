import React, { useState, useEffect } from 'react';
import { Search, Plus, Trash2, Printer, Save, FileText, Filter } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { inventoryService } from '../services/inventoryService';
import { pdfService } from '../services/pdfService';
import { customerService } from '../services/customerService';
import { salesService } from '../services/salesService';
import { useAuth } from '../AuthContext';

const Sales = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('new'); // 'new' or 'all'
    const [salesHistory, setSalesHistory] = useState([]);
    const [loading, setLoading] = useState(false);

    // POS State
    const [cart, setCart] = useState([]);
    const [customerName, setCustomerName] = useState('Walk-in Customer');
    const [paymentMethod, setPaymentMethod] = useState('Cash');
    const [paidAmount, setPaidAmount] = useState(0);
    const [taxRate, setTaxRate] = useState(0); // Add taxRate state
    const [searchQuery, setSearchQuery] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const [products, setProducts] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [searchResults, setSearchResults] = useState([]);
    const { businessId } = useAuth();

    useEffect(() => {
        if (!businessId) return;
        if (activeTab === 'all') {
            fetchSalesHistory();
        } else if (activeTab === 'new') {
            fetchProducts();
            fetchCustomers();
        }
    }, [activeTab, businessId]);

    const fetchCustomers = async () => {
        try {
            const data = await customerService.getCustomers(businessId);
            setCustomers(data || []);
        } catch (error) {
            console.error("Failed to fetch customers", error);
        }
    };

    const fetchProducts = async () => {
        try {
            const data = await inventoryService.getProducts(businessId);
            setProducts(data);
        } catch (error) {
            console.error("Failed to fetch products", error);
        }
    };

    useEffect(() => {
        if (searchQuery.trim().length > 0) {
            const lowerQuery = searchQuery.toLowerCase();
            const results = products.filter(p =>
                p.name.toLowerCase().includes(lowerQuery) ||
                (p.sku && p.sku.toLowerCase().includes(lowerQuery))
            ).slice(0, 5); // Limit to 5 suggestions
            setSearchResults(results);
        } else {
            setSearchResults([]);
        }
    }, [searchQuery, products]);

    const fetchSalesHistory = async () => {
        setLoading(true);
        try {
            const data = await salesService.getSales(businessId);
            setSalesHistory(data);
        } catch (error) {
            console.error("Failed to fetch sales history", error);
        } finally {
            setLoading(false);
        }
    };

    // POS Calculations
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const discount = cart.reduce((sum, item) => sum + (item.discount || 0), 0);
    const tax = ((subtotal - discount) * (taxRate / 100)) || 0; // Calculate tax dynamically
    const grandTotal = subtotal - discount + tax;

    // Handle initial paid amount syncing
    useEffect(() => {
        setPaidAmount(grandTotal);
    }, [grandTotal]);

    const handleAddToCart = (product) => {
        if (product.stock <= 0) {
            alert('This product is out of stock!');
            return;
        }

        const existingItem = cart.find(item => item.id === product.id);
        if (existingItem) {
            if (existingItem.qty >= product.stock) {
                alert('Cannot add more than available stock.');
                return;
            }
            setCart(cart.map(item => item.id === product.id ? { ...item, qty: item.qty + 1 } : item));
        } else {
            const newItem = {
                id: product.id,
                name: product.name,
                price: product.sale_price || product.price || 0,
                purchase_price: product.purchase_price || 0,
                qty: 1,
                discount: 0,
                stock: product.stock
            };
            setCart([...cart, newItem]);
        }
        setSearchQuery('');
        setSearchResults([]);
    };

    const updateCartItem = (id, field, value) => {
        setCart(cart.map(item => {
            if (item.id === id) {
                let numValue = Number(value);
                if (field === 'qty' && numValue > item.stock) {
                    alert('Cannot exceed available stock.');
                    numValue = item.stock;
                }
                return { ...item, [field]: numValue };
            }
            return item;
        }));
    };

    const removeFromCart = (id) => {
        setCart(cart.filter(item => item.id !== id));
    };

    const handleCompleteSale = async () => {
        if (cart.length === 0) return alert('Cart is empty!');

        setIsSaving(true);
        try {
            const saleData = {
                customer_name: customerName,
                total_amount: grandTotal,
                paid_amount: paidAmount,
                tax_amount: tax,
                tax_rate: taxRate,
                status: paidAmount >= grandTotal ? 'Paid' : (paidAmount > 0 ? 'Partial' : 'Unpaid'),
                items: JSON.stringify(cart)
            };

            await salesService.createSale(saleData, businessId);

            // Record purchase to customer if not walk-in
            if (customerName !== 'Walk-in Customer') {
                const selectedCustomer = customers.find(c => c.name === customerName);
                if (selectedCustomer) {
                    await customerService.recordPurchase(selectedCustomer.id, grandTotal);
                }
            }

            // Generate PDF logic here (mocked for now)
            alert('Sale completed successfully!');

            // Reset form
            setCart([]);
            setCustomerName('Walk-in Customer');
            setPaidAmount(0);

        } catch (error) {
            console.error('Error completing sale:', error);
            alert('Failed to complete sale. Check console.');
        } finally {
            setIsSaving(false);
        }
    };

    const handlePrintPDF = (action = 'save') => {
        if (cart.length === 0) {
            alert('Cannot print an empty cart.');
            return;
        }

        try {
            const invoiceData = {
                id: `INV-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000)}`,
                customerName: customerName || 'Walk-in Customer',
                date: new Date().toISOString().split('T')[0],
                paymentMethod,
                items: cart,
                subtotal: subtotal || 0,
                discount: discount || 0,
                tax: tax || 0,
                grandTotal: grandTotal || 0,
                paidAmount: paidAmount || 0
            };

            // Route to the rich PDF Reports visual page for both Save and Print actions
            navigate('/pdf-reports', { state: { invoiceData } });
        } catch (err) {
            console.error('Failed to generate PDF from cart:', err);
            alert('Failed to generate PDF. Check console.');
        }
    };

    const handlePrintHistorySale = (sale, action = 'save') => {
        try {
            console.log(`Generating PDF for sale (Action: ${action}):`, sale);
            let parsedItems = [{ name: 'Sale Details', qty: 1, price: sale.total_amount, discount: 0 }];
            try {
                if (sale.items) {
                    parsedItems = typeof sale.items === 'string' ? JSON.parse(sale.items) : sale.items;
                }
            } catch (e) {
                console.error('Failed to parse historical sale items', e);
            }

            const taxAmount = sale.tax_amount || 0;
            // Best effort subtotal reconstruction if not explicitly saved
            const reconstructedSubtotal = sale.total_amount - taxAmount;

            const invoiceData = {
                id: `INV-${sale.id.substring(0, 8).toUpperCase()}`,
                customerName: sale.customer_name || 'Walk-in Customer',
                date: sale.created_at ? new Date(sale.created_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
                paymentMethod: 'Cash',
                items: parsedItems,
                subtotal: reconstructedSubtotal,
                discount: 0,
                tax: taxAmount,
                grandTotal: sale.total_amount || 0,
                paidAmount: sale.paid_amount || 0
            };
            console.log('Invoice data constructed:', invoiceData);

            // Route to the rich PDF Reports visual page
            navigate('/pdf-reports', { state: { invoiceData } });
        } catch (error) {
            console.error('Failed to generate PDF:', error);
            alert('Failed to generate PDF. Check console for details.');
        }
    };

    const handleDeleteSale = async (id) => {
        if (!window.confirm('Are you sure you want to delete this sale record?')) return;
        try {
            await salesService.deleteSale(id);
            setSalesHistory(salesHistory.filter(sale => sale.id !== id));
        } catch (error) {
            console.error('Failed to delete sale', error);
            alert('Failed to delete sale. Check console.');
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '2rem' }}>

            {/* Header & Tabs */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Sales Management</h1>

                <div style={{ display: 'flex', backgroundColor: 'var(--color-bg)', padding: '0.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
                    <button
                        style={{
                            padding: '0.5rem 1rem',
                            borderRadius: 'var(--radius-sm)',
                            border: 'none',
                            backgroundColor: activeTab === 'new' ? 'var(--color-surface)' : 'transparent',
                            color: activeTab === 'new' ? 'var(--color-primary)' : 'var(--color-text-muted)',
                            fontWeight: activeTab === 'new' ? '600' : '500',
                            boxShadow: activeTab === 'new' ? 'var(--shadow-sm)' : 'none',
                            transition: 'var(--transition)'
                        }}
                        onClick={() => setActiveTab('new')}
                    >
                        New Sale
                    </button>
                    <button
                        style={{
                            padding: '0.5rem 1rem',
                            borderRadius: 'var(--radius-sm)',
                            border: 'none',
                            backgroundColor: activeTab === 'all' ? 'var(--color-surface)' : 'transparent',
                            color: activeTab === 'all' ? 'var(--color-primary)' : 'var(--color-text-muted)',
                            fontWeight: activeTab === 'all' ? '600' : '500',
                            boxShadow: activeTab === 'all' ? 'var(--shadow-sm)' : 'none',
                            transition: 'var(--transition)'
                        }}
                        onClick={() => setActiveTab('all')}
                    >
                        All Sales
                    </button>
                </div>
            </div>

            {activeTab === 'new' ? (
                /* New Sale Layout */
                <div style={{ display: 'grid', gridTemplateColumns: window.innerWidth < 1024 ? '1fr' : '2.5fr 1fr', gap: '1.5rem' }}>

                    {/* Left Column (Cart & Products) */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

                        {/* Top Bar (Customer, Date, Payment) */}
                        <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', padding: '1rem 1.5rem' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>Customer</label>
                                <select className="input" style={{ padding: '0.5rem' }} value={customerName} onChange={e => setCustomerName(e.target.value)}>
                                    <option value="Walk-in Customer">Walk-in Customer</option>
                                    {customers.map(c => (
                                        <option key={c.id} value={c.name}>{c.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>Date</label>
                                <input type="date" className="input" style={{ padding: '0.5rem' }} defaultValue={new Date().toISOString().split('T')[0]} readOnly />
                            </div>
                            <div>
                                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>Payment Method</label>
                                <select className="input" style={{ padding: '0.5rem' }} value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
                                    <option value="Cash">Cash</option>
                                    <option value="Credit Card">Credit Card</option>
                                    <option value="Bank Transfer">Bank Transfer</option>
                                </select>
                            </div>
                        </div>

                        {/* Product Search */}
                        <div style={{ position: 'relative' }}>
                            <Search size={20} style={{ position: 'absolute', left: '1rem', top: '1rem', color: 'var(--color-text-muted)' }} />
                            <input
                                type="text"
                                placeholder="Search product by name or SKU..."
                                className="input"
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                style={{ padding: '1rem 1rem 1rem 3rem', fontSize: '1rem', boxShadow: 'var(--shadow-sm)' }}
                            />
                            {searchResults.length > 0 && (
                                <div style={{
                                    position: 'absolute', top: '100%', left: 0, right: 0,
                                    backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border)',
                                    borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-lg)', zIndex: 10,
                                    marginTop: '0.5rem', overflow: 'hidden'
                                }}>
                                    {searchResults.map(p => (
                                        <div
                                            key={p.id}
                                            style={{ padding: '1rem', borderBottom: '1px solid var(--color-border)', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                                            onClick={() => handleAddToCart(p)}
                                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--color-bg)'}
                                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                        >
                                            <div>
                                                <div style={{ fontWeight: '500' }}>{p.name}</div>
                                                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{p.sku || 'N/A'} | Stock: {p.stock}</div>
                                            </div>
                                            <div style={{ fontWeight: '600', color: 'var(--color-primary)' }}>
                                                Rs {(p.sale_price || p.price || 0).toLocaleString()}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Cart Table */}
                        <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                <thead>
                                    <tr style={{ backgroundColor: 'var(--color-bg)', borderBottom: '1px solid var(--color-border)' }}>
                                        <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Product</th>
                                        <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem', width: '100px' }}>Qty</th>
                                        <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Price</th>
                                        <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem', width: '120px' }}>Discount</th>
                                        <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Total</th>
                                        <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem', textAlign: 'center' }}></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {cart.map((item) => (
                                        <tr key={item.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                                            <td style={{ padding: '1rem', fontWeight: '500' }}>{item.name}</td>
                                            <td style={{ padding: '1rem' }}>
                                                <input type="number" className="input" style={{ padding: '0.25rem', width: '60px', textAlign: 'center' }} value={item.qty} min="1" onChange={e => updateCartItem(item.id, 'qty', e.target.value)} />
                                            </td>
                                            <td style={{ padding: '1rem' }}>
                                                <input type="number" className="input" style={{ padding: '0.25rem', width: '80px' }} value={item.price} onChange={e => updateCartItem(item.id, 'price', e.target.value)} />
                                            </td>
                                            <td style={{ padding: '1rem' }}>
                                                <input type="number" className="input" style={{ padding: '0.25rem', width: '80px' }} value={item.discount} onChange={e => updateCartItem(item.id, 'discount', e.target.value)} />
                                            </td>
                                            <td style={{ padding: '1rem', fontWeight: '600' }}>{((item.price * item.qty) - (item.discount || 0)).toLocaleString()}</td>
                                            <td style={{ padding: '1rem', textAlign: 'center' }}>
                                                <button style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer' }} onClick={() => removeFromCart(item.id)}>
                                                    <Trash2 size={18} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                    {cart.length === 0 && (
                                        <tr>
                                            <td colSpan="6" style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                                                Cart is empty. Search products to add.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                    </div>

                    {/* Right Sidebar Summary */}
                    <div className="card" style={{ display: 'flex', flexDirection: 'column', height: 'fit-content' }}>
                        <h2 style={{ fontSize: '1.125rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '1rem' }}>Order Summary</h2>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1.5rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-text-muted)' }}>
                                <span>Subtotal</span>
                                <span style={{ color: 'var(--color-text)' }}>Rs {subtotal.toLocaleString()}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-danger)' }}>
                                <span>Discount</span>
                                <span>- Rs {discount.toLocaleString()}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <span>Tax (%)</span>
                                    <input
                                        type="number"
                                        className="input"
                                        style={{ width: '60px', padding: '0.25rem', textAlign: 'center' }}
                                        value={taxRate}
                                        min="0"
                                        onChange={e => setTaxRate(Number(e.target.value))}
                                    />
                                </div>
                                <span style={{ color: 'var(--color-text)' }}>+ Rs {tax.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>

                            <div style={{ marginTop: '0.5rem', paddingTop: '1rem', borderTop: '1px dashed var(--color-border)', display: 'flex', justifyContent: 'space-between', fontWeight: '700', fontSize: '1.25rem', color: 'var(--color-primary-dark)' }}>
                                <span>Grand Total</span>
                                <span>Rs {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Paid Amount</label>
                                <input type="number" className="input" style={{ fontSize: '1.125rem', fontWeight: '600' }} value={paidAmount} onChange={e => setPaidAmount(Number(e.target.value))} />
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem', backgroundColor: 'var(--color-bg)', borderRadius: 'var(--radius-sm)' }}>
                                <span style={{ color: 'var(--color-text-muted)' }}>Remaining</span>
                                <span style={{ fontWeight: '600', color: (grandTotal - paidAmount) > 0 ? 'var(--color-danger)' : 'var(--color-success)' }}>
                                    Rs {Math.max(0, grandTotal - paidAmount).toLocaleString()}
                                </span>
                            </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            <button className="btn btn-primary" style={{ width: '100%', padding: '1rem' }} onClick={handleCompleteSale} disabled={isSaving || cart.length === 0}>
                                <Save size={20} /> {isSaving ? 'Saving...' : 'Complete Sale'}
                            </button>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                <button className="btn btn-secondary" onClick={() => handlePrintPDF('save')}>
                                    <FileText size={18} /> PDF
                                </button>
                                <button className="btn btn-secondary" onClick={() => handlePrintPDF('print')}>
                                    <Printer size={18} /> Print
                                </button>
                            </div>
                        </div>
                    </div>

                </div>
            ) : (
                /* All Sales Layout */
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

                    <div className="card" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end', padding: '1rem 1.5rem' }}>
                        <div style={{ flex: '1', minWidth: '200px' }}>
                            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>Date Range</label>
                            <select className="input" style={{ padding: '0.5rem' }}>
                                <option>Today</option>
                                <option>Last 7 Days</option>
                                <option>This Month</option>
                                <option>Custom Range</option>
                            </select>
                        </div>
                        <div style={{ flex: '1', minWidth: '200px' }}>
                            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>Payment Status</label>
                            <select className="input" style={{ padding: '0.5rem' }}>
                                <option>All Statuses</option>
                                <option>Paid</option>
                                <option>Partial</option>
                                <option>Unpaid</option>
                            </select>
                        </div>
                        <div style={{ flex: '2', minWidth: '250px', position: 'relative' }}>
                            <Search size={16} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--color-text-muted)' }} />
                            <input type="text" className="input" placeholder="Search by Invoice # or Customer" style={{ paddingLeft: '2.5rem', padding: '0.5rem 0.5rem 0.5rem 2.5rem' }} />
                        </div>
                        <button className="btn btn-secondary" style={{ padding: '0.5rem 1rem' }}>
                            <Filter size={18} /> Filter
                        </button>
                    </div>

                    <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead>
                                <tr style={{ backgroundColor: 'var(--color-bg)', borderBottom: '1px solid var(--color-border)' }}>
                                    <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Invoice #</th>
                                    <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Customer</th>
                                    <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Date</th>
                                    <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Amount</th>
                                    <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Paid</th>
                                    <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Status</th>
                                    <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem', textAlign: 'center' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan="7" style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                                            Loading sales history...
                                        </td>
                                    </tr>
                                ) : salesHistory.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                                            No sales found.
                                        </td>
                                    </tr>
                                ) : salesHistory.map((sale) => (
                                    <tr key={sale.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                                        <td style={{ padding: '1rem', fontWeight: '600', color: 'var(--color-primary)' }}>{sale.id.substring(0, 8)}</td>
                                        <td style={{ padding: '1rem' }}>{sale.customer_name || 'Walk-in Customer'}</td>
                                        <td style={{ padding: '1rem', color: 'var(--color-text-muted)' }}>{new Date(sale.created_at).toLocaleDateString()}</td>
                                        <td style={{ padding: '1rem', fontWeight: '600' }}>Rs {sale.total_amount?.toLocaleString() || 0}</td>
                                        <td style={{ padding: '1rem' }}>Rs {sale.paid_amount?.toLocaleString() || 0}</td>
                                        <td style={{ padding: '1rem' }}>
                                            <span style={{
                                                color: sale.status === 'Paid' ? 'var(--color-success)' : sale.status === 'Partial' ? 'var(--color-warning)' : 'var(--color-danger)',
                                                backgroundColor: sale.status === 'Paid' ? 'rgba(16, 185, 129, 0.1)' : sale.status === 'Partial' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                                                padding: '0.25rem 0.5rem',
                                                borderRadius: 'var(--radius-full)',
                                                fontSize: '0.75rem',
                                                fontWeight: '600'
                                            }}>
                                                {sale.status || 'Paid'}
                                            </span>
                                        </td>
                                        <td style={{ padding: '1rem', display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
                                            <button onClick={() => handlePrintHistorySale(sale, 'save')} title="View PDF" style={{ background: 'none', border: 'none', color: 'var(--color-info)', cursor: 'pointer' }}><FileText size={18} /></button>
                                            <button onClick={() => handlePrintHistorySale(sale, 'print')} title="Print" style={{ background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer' }}><Printer size={18} /></button>
                                            <button onClick={() => handleDeleteSale(sale.id)} title="Delete Sale" style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer' }}><Trash2 size={18} /></button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Sales;
