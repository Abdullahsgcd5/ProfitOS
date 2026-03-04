import React, { useState, useEffect } from 'react';
import { Search, Plus, Trash2, Printer, Save, FileText, Filter, ShoppingCart, Users, Calendar, CreditCard, Zap, ArrowRight, Package } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { inventoryService } from '../services/inventoryService';
import { customerService } from '../services/customerService';
import { salesService } from '../services/salesService';
import { useAuth } from '../AuthContext';
import { useSettings } from '../SettingsContext';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { loyaltyService } from '../services/loyaltyService';

const Sales = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('new');
    const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);
    const [salesHistory, setSalesHistory] = useState([]);
    const [loading, setLoading] = useState(false);

    // POS State
    const { settings } = useSettings();
    const [cart, setCart] = useState([]);
    const [customerName, setCustomerName] = useState('Walk-in Customer');
    const [paymentMethod, setPaymentMethod] = useState('Cash');
    const [paidAmount, setPaidAmount] = useState(0);
    const [taxRate, setTaxRate] = useState(settings?.taxRate || 0);
    const [searchQuery, setSearchQuery] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [scanning, setScanning] = useState(false);
    const [products, setProducts] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [searchResults, setSearchResults] = useState([]);
    const { businessId } = useAuth();

    useEffect(() => {
        const onResize = () => setIsMobile(window.innerWidth < 1024);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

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

            // If a customer is selected, update loyalty info
            if (customerName !== 'Walk-in Customer') {
                const selected = data.find(c => c.name === customerName);
                if (selected) {
                    setAvailablePoints(selected.loyalty_points || 0);
                    setAvailableCredit(selected.store_credit || 0);
                }
            }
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

    // Webcam Barcode Scanner
    useEffect(() => {
        let scanner = null;
        if (scanning) {
            scanner = new Html5QrcodeScanner('reader', { qrbox: { width: 250, height: 100 }, fps: 10 });
            scanner.render(
                (result) => {
                    scanner.clear();
                    setScanning(false);
                    setSearchQuery(result);
                    const exactMatch = products.find(p => p.sku === result || String(p.barcode) === result || p.name === result);
                    if (exactMatch) {
                        handleAddToCart(exactMatch);
                    } else {
                        alert('Barcode scanned but no matching product found: ' + result);
                    }
                },
                (err) => {
                    // Ignore frame errors
                }
            );
        }
        return () => {
            if (scanner) scanner.clear().catch(e => console.error("Scanner clear error", e));
        };
    }, [scanning, products]);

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

            // Loyalty & Credit Logic
            if (customerName !== 'Walk-in Customer') {
                const selectedCustomer = customers.find(c => c.name === customerName);
                if (selectedCustomer) {
                    // 1. Record basic purchase
                    await customerService.recordPurchase(selectedCustomer.id, grandTotal);

                    // 2. Award Points (e.g., 1 point per Rs 100)
                    const pointsToAward = Math.floor(grandTotal / 100);
                    if (pointsToAward > 0) {
                        await loyaltyService.adjustLoyalty(selectedCustomer.id, businessId, pointsToAward, 'Earned', `Points earned on Sale #${new Date().getTime()}`);
                    }

                    // 3. Deduct if paid via Credit/Points
                    if (paymentMethod === 'Store Credit') {
                        await loyaltyService.adjustStoreCredit(selectedCustomer.id, businessId, -grandTotal, 'Used', `Used for purchase`);
                    } else if (paymentMethod === 'Loyalty Points') {
                        await loyaltyService.adjustLoyalty(selectedCustomer.id, businessId, -grandTotal, 'Redeemed', `Redeemed for purchase`);
                    }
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

    const handlePrintPDF = () => {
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '2rem' }}>

            {/* ── Premium Header ── */}
            <div style={{
                background: 'linear-gradient(135deg, rgba(163,230,53,0.07), rgba(74,222,128,0.03))',
                border: '1px solid rgba(163,230,53,0.1)', borderRadius: '20px',
                padding: '1rem 1.25rem',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'linear-gradient(135deg, #bdf44a, #4ade80)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 16px rgba(163,230,53,0.3)' }}>
                        <ShoppingCart size={18} color="#000" strokeWidth={2.5} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '1.1rem', fontWeight: '900', margin: 0, color: '#fff', letterSpacing: '-0.02em' }}>Sales Management</h1>
                        <p style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', margin: 0, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>POS · Orders · History</p>
                    </div>
                </div>
                {/* Pill Tabs */}
                <div style={{ display: 'flex', backgroundColor: 'rgba(255,255,255,0.03)', padding: '3px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.06)' }}>
                    {[['new', '+ New Sale', <ShoppingCart size={13} />], ['all', 'All Sales', <FileText size={13} />]].map(([id, label, icon]) => (
                        <button key={id} onClick={() => setActiveTab(id)} style={{
                            padding: '0.45rem 0.875rem', borderRadius: '9px', border: 'none', cursor: 'pointer',
                            background: activeTab === id ? 'rgba(163,230,53,0.15)' : 'transparent',
                            color: activeTab === id ? '#bdf44a' : 'rgba(255,255,255,0.4)',
                            fontWeight: '700', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: '0.35rem',
                            boxShadow: activeTab === id ? '0 0 12px rgba(163,230,53,0.15)' : 'none',
                            transition: 'all 0.15s'
                        }}>{icon} {label}</button>
                    ))}
                </div>
            </div>

            {activeTab === 'new' ? (
                /* New Sale Layout */
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '2.5fr 1fr', gap: '1.25rem' }}>

                    {/* Left Column (Cart & Products) */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

                        {/* ── Top Bar ── */}
                        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3,1fr)', gap: '0.75rem' }}>
                            {[
                                { label: '👤 Customer', icon: <Users size={13} />, field: 'customer', isSelect: true },
                                { label: '📅 Date', icon: <Calendar size={13} />, field: 'date', isDate: true },
                                { label: '💳 Payment', icon: <CreditCard size={13} />, field: 'payment', isSelect: true }
                            ].map((f, i) => (
                                <div key={i} style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '14px', padding: '0.75rem' }}>
                                    <div style={{ fontSize: '0.62rem', fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '0.4rem' }}>{f.label}</div>
                                    {f.isDate ? (
                                        <input type="date" className="input" style={{ padding: '0.4rem 0.5rem', fontSize: '0.82rem', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '9px', color: '#fff', width: '100%', boxSizing: 'border-box' }} defaultValue={new Date().toISOString().split('T')[0]} readOnly />
                                    ) : f.field === 'customer' ? (
                                        <select className="input" style={{ padding: '0.4rem 0.5rem', fontSize: '0.82rem', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '9px', color: '#fff', width: '100%', appearance: 'auto' }} value={customerName} onChange={e => setCustomerName(e.target.value)}>
                                            <option value="Walk-in Customer">Walk-in Customer</option>
                                            {customers.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                                        </select>
                                    ) : (
                                        <select className="input" style={{ padding: '0.4rem 0.5rem', fontSize: '0.82rem', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '9px', color: '#fff', width: '100%', appearance: 'auto' }} value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
                                            <option value="Cash">💵 Cash</option>
                                            <option value="Credit Card">💳 Credit Card</option>
                                            <option value="Bank Transfer">🏦 Bank Transfer</option>
                                            <option value="Store Credit">🏪 Store Credit</option>
                                            <option value="Loyalty Points">⭐ Loyalty Points</option>
                                        </select>
                                    )}
                                </div>
                            ))}
                        </div>

                        {/* Product Search & Barcode Add */}
                        <div style={{ position: 'relative', display: 'flex', gap: '0.5rem' }}>
                            <div style={{ position: 'relative', flex: 1 }}>
                                <Search size={20} style={{ position: 'absolute', left: '1rem', top: '1rem', color: 'var(--color-text-muted)' }} />
                                <input
                                    type="text"
                                    placeholder="Scan Barcode or Search product..."
                                    className="input"
                                    value={searchQuery}
                                    onChange={e => setSearchQuery(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            const exactMatch = products.find(p => p.sku === searchQuery || String(p.barcode) === searchQuery || p.name === searchQuery);
                                            if (exactMatch) {
                                                handleAddToCart(exactMatch);
                                            }
                                        }
                                    }}
                                    style={{ padding: '1rem 1rem 1rem 3rem', fontSize: '1rem', boxShadow: 'var(--shadow-sm)', width: '100%' }}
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
                            <button
                                className="btn btn-secondary"
                                onClick={() => setScanning(!scanning)}
                                style={{ padding: '0 1.5rem' }}
                            >
                                {scanning ? 'Cancel Scan' : '📷 Web Scanner'}
                            </button>
                        </div>

                        {scanning && (
                            <div className="card" style={{ padding: '1rem', display: 'flex', justifyContent: 'center' }}>
                                <div id="reader" style={{ width: '100%', maxWidth: '400px' }}></div>
                            </div>
                        )}

                        {/* ── Quick Add Chips ── */}
                        {products.length > 0 && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontSize: '0.65rem', fontWeight: '800', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.8px', display: 'flex', alignItems: 'center', gap: '0.35rem' }}><Zap size={10} color="#bdf44a" /> Quick Add</span>
                                    <span style={{ fontSize: '0.65rem', color: '#bdf44a', cursor: 'pointer', fontWeight: '700' }} onClick={fetchProducts}>↻ Refresh</span>
                                </div>
                                <div style={{ display: 'flex', gap: '0.6rem', overflowX: 'auto', paddingBottom: '0.25rem', scrollbarWidth: 'none' }}>
                                    {products.filter(p => p.stock > 0).slice(0, 10).map(p => (
                                        <div key={p.id} onClick={() => handleAddToCart(p)} style={{
                                            minWidth: '110px', padding: '0.6rem 0.75rem',
                                            background: 'rgba(255,255,255,0.025)',
                                            border: '1px solid rgba(163,230,53,0.12)',
                                            borderRadius: '12px', cursor: 'pointer',
                                            display: 'flex', flexDirection: 'column', gap: '0.2rem',
                                            transition: 'all 0.15s', flexShrink: 0
                                        }}
                                            onMouseEnter={e => { e.currentTarget.style.borderColor = '#bdf44a'; e.currentTarget.style.background = 'rgba(163,230,53,0.07)'; }}
                                            onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(163,230,53,0.12)'; e.currentTarget.style.background = 'rgba(255,255,255,0.025)'; }}
                                        >
                                            <div style={{ fontWeight: '700', fontSize: '0.75rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: '#fff' }}>{p.name}</div>
                                            <div style={{ fontSize: '0.68rem', color: '#bdf44a', fontWeight: '800' }}>Rs {p.sale_price?.toLocaleString()}</div>
                                            <div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.3)', fontWeight: '600' }}>Stock: {p.stock}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Cart Area */}
                        <div className="card" style={{ padding: 0 }}>
                            {/* Desktop Table View */}
                            <div className="desktop-only" style={{ overflowX: 'auto' }}>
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

                            {/* Mobile Cart Cards */}
                            <div className="mobile-only" style={{ padding: '0.75rem' }}>
                                {cart.length === 0 ? (
                                    <div style={{ padding: '2rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
                                        <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'rgba(163,230,53,0.06)', border: '1px dashed rgba(163,230,53,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <ShoppingCart size={20} color="rgba(163,230,53,0.4)" />
                                        </div>
                                        <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.78rem', fontWeight: '600', margin: 0 }}>Cart is empty.</p>
                                        <p style={{ color: 'rgba(255,255,255,0.2)', fontSize: '0.65rem', margin: 0 }}>Search or tap a product above</p>
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                                        {cart.map(item => (
                                            <div key={item.id} style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(163,230,53,0.1)', borderRadius: '14px', padding: '0.875rem', position: 'relative', overflow: 'hidden' }}>
                                                <div style={{ position: 'absolute', top: 0, left: 0, width: '3px', height: '100%', background: 'linear-gradient(to bottom, #bdf44a, #4ade80)' }} />
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem', paddingLeft: '0.5rem' }}>
                                                    <div>
                                                        <div style={{ fontWeight: '800', fontSize: '0.85rem', color: '#fff' }}>{item.name}</div>
                                                        <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.35)', fontWeight: '600' }}>Rs {item.price.toLocaleString()} / unit</div>
                                                    </div>
                                                    <button onClick={() => removeFromCart(item.id)} style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.2)', borderRadius: '8px', color: '#f87171', cursor: 'pointer', padding: '0.3rem', display: 'flex' }}><Trash2 size={14} /></button>
                                                </div>
                                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', paddingLeft: '0.5rem' }}>
                                                    <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '9px', padding: '0.4rem 0.5rem' }}>
                                                        <div style={{ fontSize: '0.55rem', fontWeight: '700', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', marginBottom: '3px' }}>Qty</div>
                                                        <input type="number" className="input" style={{ padding: '0.2rem', width: '100%', fontSize: '0.85rem', fontWeight: '700', background: 'transparent', border: 'none', color: '#fff', outline: 'none' }} value={item.qty} min="1" onChange={e => updateCartItem(item.id, 'qty', e.target.value)} />
                                                    </div>
                                                    <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '9px', padding: '0.4rem 0.5rem' }}>
                                                        <div style={{ fontSize: '0.55rem', fontWeight: '700', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', marginBottom: '3px' }}>Discount</div>
                                                        <input type="number" className="input" style={{ padding: '0.2rem', width: '100%', fontSize: '0.85rem', fontWeight: '700', background: 'transparent', border: 'none', color: '#f87171', outline: 'none' }} value={item.discount} onChange={e => updateCartItem(item.id, 'discount', e.target.value)} />
                                                    </div>
                                                </div>
                                                <div style={{ marginTop: '0.5rem', paddingLeft: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <span style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.3)', fontWeight: '600' }}>Line Total</span>
                                                    <span style={{ fontSize: '1rem', fontWeight: '900', color: '#bdf44a' }}>Rs {((item.price * item.qty) - (item.discount || 0)).toLocaleString()}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                    </div>

                    {/* ── Premium Order Summary Sidebar ── */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', height: 'fit-content' }}>
                        <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(163,230,53,0.1)', borderRadius: '20px', overflow: 'hidden' }}>
                            {/* Summary header */}
                            <div style={{ padding: '0.875rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'linear-gradient(90deg, rgba(163,230,53,0.06), transparent)', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                <div style={{ width: '26px', height: '26px', borderRadius: '8px', background: 'rgba(163,230,53,0.1)', border: '1px solid rgba(163,230,53,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#bdf44a' }}><Package size={13} /></div>
                                <h2 style={{ margin: 0, fontSize: '0.875rem', fontWeight: '800', color: '#fff' }}>Order Summary</h2>
                            </div>
                            <div style={{ padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                                {[
                                    { label: 'Subtotal', val: `Rs ${subtotal.toLocaleString()}`, color: 'rgba(255,255,255,0.6)' },
                                    { label: 'Discount', val: `- Rs ${discount.toLocaleString()}`, color: '#f87171' },
                                ].map(r => (
                                    <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.4)', fontWeight: '600' }}>{r.label}</span>
                                        <span style={{ fontSize: '0.82rem', fontWeight: '700', color: r.color }}>{r.val}</span>
                                    </div>
                                ))}
                                {/* Tax row with input */}
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                        <span style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.4)', fontWeight: '600' }}>Tax</span>
                                        <input type="number" style={{ width: '44px', padding: '0.15rem 0.3rem', fontSize: '0.72rem', fontWeight: '700', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: '#fff', textAlign: 'center', outline: 'none' }} value={taxRate} min="0" onChange={e => setTaxRate(Number(e.target.value))} />
                                        <span style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.3)', fontWeight: '600' }}>%</span>
                                    </div>
                                    <span style={{ fontSize: '0.82rem', fontWeight: '700', color: 'rgba(255,255,255,0.6)' }}>+ Rs {tax.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                                </div>
                                {/* Grand Total */}
                                <div style={{ marginTop: '0.25rem', paddingTop: '0.75rem', borderTop: '1px dashed rgba(163,230,53,0.2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontSize: '0.82rem', fontWeight: '800', color: '#fff' }}>Grand Total</span>
                                    <span style={{ fontSize: '1.2rem', fontWeight: '900', color: '#bdf44a', letterSpacing: '-0.03em' }}>Rs {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                                </div>
                            </div>
                        </div>

                        {/* Paid Amount + Balance */}
                        <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '16px', padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                            <div style={{ fontSize: '0.62rem', fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Paid Amount</div>
                            <input type="number" style={{ fontSize: '1.1rem', fontWeight: '900', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '10px', color: '#fff', padding: '0.5rem 0.75rem', outline: 'none', width: '100%', boxSizing: 'border-box', letterSpacing: '-0.02em' }} value={paidAmount} onChange={e => setPaidAmount(Number(e.target.value))} />
                            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.65rem 0.875rem', background: (grandTotal - paidAmount) > 0 ? 'rgba(248,113,113,0.06)' : 'rgba(74,222,128,0.06)', borderRadius: '10px', border: `1px solid ${(grandTotal - paidAmount) > 0 ? 'rgba(248,113,113,0.15)' : 'rgba(74,222,128,0.15)'}` }}>
                                <span style={{ fontSize: '0.72rem', fontWeight: '700', color: 'rgba(255,255,255,0.4)' }}>Balance Due</span>
                                <span style={{ fontSize: '0.95rem', fontWeight: '900', color: (grandTotal - paidAmount) > 0 ? '#f87171' : '#4ade80', letterSpacing: '-0.02em' }}>
                                    Rs {Math.max(0, grandTotal - paidAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </span>
                            </div>
                        </div>

                        {/* Action buttons */}
                        <button
                            onClick={handleCompleteSale} disabled={isSaving || cart.length === 0}
                            style={{ width: '100%', padding: '0.875rem', borderRadius: '14px', border: 'none', cursor: (isSaving || cart.length === 0) ? 'not-allowed' : 'pointer', background: 'linear-gradient(135deg, #bdf44a, #4ade80)', color: '#000', fontWeight: '900', fontSize: '0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', boxShadow: '0 4px 18px rgba(163,230,53,0.35)', opacity: cart.length === 0 ? 0.5 : 1, letterSpacing: '-0.01em', transition: 'all 0.15s' }}
                        >
                            {isSaving ? '⏳ Saving...' : <><Save size={17} /> Complete Sale <ArrowRight size={16} /></>}
                        </button>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                            <button className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', fontSize: '0.78rem', fontWeight: '700', padding: '0.6rem' }} onClick={() => handlePrintPDF('save')}>
                                <FileText size={15} /> PDF
                            </button>
                            <button className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', fontSize: '0.78rem', fontWeight: '700', padding: '0.6rem' }} onClick={() => handlePrintPDF('print')}>
                                <Printer size={15} /> Print
                            </button>
                        </div>
                    </div>

                </div>
            ) : (
                /* All Sales Layout (Premium V2) */
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'flex-end', padding: '1.25rem', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '20px' }}>
                        <div style={{ flex: '1', minWidth: '200px' }}>
                            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '800', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '0.5rem' }}>Date Range</label>
                            <select className="input" style={{ padding: '0.875rem 1rem', fontSize: '0.9rem', fontWeight: '700', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', color: '#fff', width: '100%', appearance: 'auto', outline: 'none' }}>
                                <option>Today</option>
                                <option>Last 7 Days</option>
                                <option>This Month</option>
                                <option>Custom Range</option>
                            </select>
                        </div>
                        <div style={{ flex: '1', minWidth: '200px' }}>
                            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '800', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '0.5rem' }}>Payment Status</label>
                            <select className="input" style={{ padding: '0.875rem 1rem', fontSize: '0.9rem', fontWeight: '700', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', color: '#fff', width: '100%', appearance: 'auto', outline: 'none' }}>
                                <option>All Statuses</option>
                                <option>Paid</option>
                                <option>Partial</option>
                                <option>Unpaid</option>
                            </select>
                        </div>
                        <div style={{ flex: '2', minWidth: '250px', position: 'relative' }}>
                            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.4)' }} />
                            <input type="text" placeholder="Search by Invoice # or Customer" style={{ padding: '0.875rem 1rem 0.875rem 2.8rem', fontSize: '0.9rem', fontWeight: '500', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', color: '#fff', width: '100%', outline: 'none', boxSizing: 'border-box' }} />
                        </div>
                        <button style={{ padding: '0.875rem 1.5rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: '#fff', fontWeight: '800', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', transition: 'all 0.15s' }}>
                            <Filter size={16} /> Filter
                        </button>
                    </div>

                    {/* Desktop Table (Premium V2) */}
                    <div className="desktop-only" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '20px', overflow: 'hidden' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead>
                                <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                                    {['Invoice #', 'Customer', 'Date', 'Amount', 'Paid', 'Status', 'Actions'].map((h, i) => (
                                        <th key={h} style={{ padding: '1rem', fontSize: '0.7rem', fontWeight: '800', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.8px', textAlign: i === 6 ? 'center' : 'left' }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan="7" style={{ padding: '3rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)', fontSize: '0.85rem', fontWeight: '600' }}>
                                            Loading history...
                                        </td>
                                    </tr>
                                ) : salesHistory.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" style={{ padding: '3rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)', fontSize: '0.85rem', fontWeight: '600' }}>
                                            No sales found.
                                        </td>
                                    </tr>
                                ) : salesHistory.map((sale) => (
                                    <tr key={sale.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                                        <td style={{ padding: '1rem', fontWeight: '800', color: '#bdf44a', fontSize: '0.9rem' }}>#{sale.id.substring(0, 8)}</td>
                                        <td style={{ padding: '1rem', fontWeight: '700', color: '#fff', fontSize: '0.9rem' }}>{sale.customer_name || 'Walk-in Customer'}</td>
                                        <td style={{ padding: '1rem', color: 'rgba(255,255,255,0.5)', fontSize: '0.85rem', fontWeight: '600' }}>{new Date(sale.created_at).toLocaleDateString()}</td>
                                        <td style={{ padding: '1rem', fontWeight: '800', color: '#fff', fontSize: '0.9rem' }}>Rs {sale.total_amount?.toLocaleString() || 0}</td>
                                        <td style={{ padding: '1rem', fontWeight: '700', color: 'rgba(255,255,255,0.5)', fontSize: '0.9rem' }}>Rs {sale.paid_amount?.toLocaleString() || 0}</td>
                                        <td style={{ padding: '1rem' }}>
                                            <span style={{
                                                color: sale.status === 'Paid' ? '#4ade80' : sale.status === 'Partial' ? '#fbbf24' : '#f87171',
                                                backgroundColor: sale.status === 'Paid' ? 'rgba(74, 222, 128, 0.1)' : sale.status === 'Partial' ? 'rgba(251, 191, 36, 0.1)' : 'rgba(248, 113, 113, 0.1)',
                                                border: `1px solid ${sale.status === 'Paid' ? 'rgba(74, 222, 128, 0.25)' : sale.status === 'Partial' ? 'rgba(251, 191, 36, 0.25)' : 'rgba(248, 113, 113, 0.25)'}`,
                                                padding: '0.25rem 0.6rem',
                                                borderRadius: '8px',
                                                fontSize: '0.7rem',
                                                fontWeight: '800'
                                            }}>
                                                {sale.status || 'Paid'}
                                            </span>
                                        </td>
                                        <td style={{ padding: '1rem', display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                                            <button onClick={() => handlePrintHistorySale(sale, 'save')} title="View PDF" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', color: '#fff', cursor: 'pointer', padding: '0.4rem', display: 'flex' }}><FileText size={16} /></button>
                                            <button onClick={() => handlePrintHistorySale(sale, 'print')} title="Print" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', color: '#fff', cursor: 'pointer', padding: '0.4rem', display: 'flex' }}><Printer size={16} /></button>
                                            <button onClick={() => handleDeleteSale(sale.id)} title="Delete Sale" style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.2)', borderRadius: '8px', color: '#fca5a5', cursor: 'pointer', padding: '0.4rem', display: 'flex' }}><Trash2 size={16} /></button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile Card List (Premium V2) */}
                    <div className="mobile-only" style={{ paddingBottom: '1rem' }}>
                        {loading ? (
                            <div style={{ padding: '3rem 2rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)', fontSize: '0.85rem', fontWeight: '600' }}>Loading history...</div>
                        ) : salesHistory.length === 0 ? (
                            <div style={{ padding: '3rem 2rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)', fontSize: '0.85rem', fontWeight: '600' }}>No sales history found.</div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                {salesHistory.map(sale => (
                                    <div key={sale.id} style={{
                                        background: 'linear-gradient(145deg, rgba(255,255,255,0.03), rgba(255,255,255,0.01))',
                                        border: '1px solid rgba(255,255,255,0.05)',
                                        borderRadius: '20px', padding: '1.25rem', position: 'relative', overflow: 'hidden',
                                        boxShadow: '0 8px 24px rgba(0,0,0,0.2)'
                                    }}>
                                        {/* Edge color bar based on status */}
                                        <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', background: sale.status === 'Paid' ? 'linear-gradient(to bottom, #4ade80, #22c55e)' : sale.status === 'Partial' ? 'linear-gradient(to bottom, #fbbf24, #f59e0b)' : 'linear-gradient(to bottom, #f87171, #ef4444)' }} />

                                        {/* Row 1: ID, Status */}
                                        <div style={{ paddingLeft: '0.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                                            <div>
                                                <div style={{ fontWeight: '900', fontSize: '1.1rem', color: '#bdf44a', letterSpacing: '-0.3px', marginBottom: '0.2rem' }}>#{sale.id.substring(0, 8)}</div>
                                                <div style={{ fontSize: '0.9rem', color: '#fff', fontWeight: '700' }}>{sale.customer_name || 'Walk-in Customer'}</div>
                                            </div>
                                            <span style={{
                                                color: sale.status === 'Paid' ? '#a3e635' : sale.status === 'Partial' ? '#fbbf24' : '#f87171',
                                                fontSize: '0.75rem', fontWeight: '800'
                                            }}>{sale.status || 'Paid'}</span>
                                        </div>

                                        {/* Row 2: Stats */}
                                        <div style={{ paddingLeft: '0.5rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1.25rem', marginBottom: '1.25rem' }}>
                                            <div>
                                                <div style={{ fontSize: '0.65rem', fontWeight: '800', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '0.3rem' }}>Date</div>
                                                <div style={{ fontSize: '0.9rem', fontWeight: '800', color: '#fff' }}>{new Date(sale.created_at).toLocaleDateString()}</div>
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '0.65rem', fontWeight: '800', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '0.3rem' }}>Total</div>
                                                <div style={{ fontSize: '1rem', fontWeight: '900', color: '#fff' }}>Rs {sale.total_amount?.toLocaleString() || 0}</div>
                                            </div>
                                        </div>

                                        {/* Row 3: Actions */}
                                        <div style={{ paddingLeft: '0.5rem', display: 'flex', gap: '0.5rem' }}>
                                            <button onClick={() => handlePrintHistorySale(sale, 'save')} style={{ flex: 1, padding: '0.6rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', cursor: 'pointer', fontWeight: '700', fontSize: '0.8rem' }}><FileText size={14} /> PDF</button>
                                            <button onClick={() => handleDeleteSale(sale.id)} style={{ flex: 1, padding: '0.6rem', borderRadius: '12px', border: '1px solid rgba(248,113,113,0.15)', background: 'rgba(248,113,113,0.05)', color: '#fca5a5', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', cursor: 'pointer', fontWeight: '700', fontSize: '0.8rem' }}><Trash2 size={14} /> Delete</button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Sales;
