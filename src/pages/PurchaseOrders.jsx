import React, { useState, useEffect } from 'react';
import { Search, Plus, Trash2, CheckCircle, Clock, Send, X, Package, ShoppingCart, Building2, Calendar, AlertCircle } from 'lucide-react';
import { poService } from '../services/poService';
import { supplierService } from '../services/supplierService';
import { inventoryService } from '../services/inventoryService';
import { useAuth } from '../AuthContext';

/* ── Status styles ── */
const STATUS = {
    Draft: { bg: 'rgba(148,163,184,0.1)', border: 'rgba(148,163,184,0.2)', color: '#94a3b8', icon: <Clock size={11} /> },
    Sent: { bg: 'rgba(96,165,250,0.12)', border: 'rgba(96,165,250,0.25)', color: '#60a5fa', icon: <Send size={11} /> },
    Received: { bg: 'rgba(74,222,128,0.12)', border: 'rgba(74,222,128,0.25)', color: '#4ade80', icon: <CheckCircle size={11} /> },
    Canceled: { bg: 'rgba(248,113,113,0.12)', border: 'rgba(248,113,113,0.25)', color: '#f87171', icon: <AlertCircle size={11} /> },
};

const StatusBadge = ({ status }) => {
    const s = STATUS[status] || STATUS.Draft;
    return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.15rem 0.5rem', borderRadius: '8px', fontSize: '0.6rem', fontWeight: '800', background: s.bg, border: `1px solid ${s.border}`, color: s.color, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
            {s.icon}{status}
        </span>
    );
};

const FL = ({ children, required }) => (
    <label style={{ display: 'block', fontSize: '0.62rem', fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '0.4rem' }}>
        {children}{required && <span style={{ color: '#f87171', marginLeft: '2px' }}>*</span>}
    </label>
);

const inputSt = {
    width: '100%', padding: '0.65rem 0.875rem',
    background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: '12px', color: '#fff', fontSize: '0.82rem',
    outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box',
};

const PurchaseOrders = () => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const { businessId } = useAuth();
    const [suppliers, setSuppliers] = useState([]);
    const [products, setProducts] = useState([]);
    const [selectedSupplier, setSelectedSupplier] = useState('');
    const [cart, setCart] = useState([]);
    const [searchProduct, setSearchProduct] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (businessId) { fetchOrders(); fetchSuppliers(); fetchProducts(); }
    }, [businessId]);

    const fetchOrders = async () => {
        try { setOrders(await poService.getPurchaseOrders(businessId)); }
        catch (e) { console.error('Failed to fetch POs', e); }
        finally { setLoading(false); }
    };

    const fetchSuppliers = async () => {
        try { setSuppliers(await supplierService.getSuppliers(businessId)); }
        catch (e) { console.error(e); }
    };

    const fetchProducts = async () => {
        try { setProducts(await inventoryService.getProducts(businessId)); }
        catch (e) { console.error(e); }
    };

    const addToPOCart = (product) => {
        const existing = cart.find(i => i.product_id === product.id);
        if (existing) {
            setCart(cart.map(i => i.product_id === product.id ? { ...i, qty: i.qty + 1 } : i));
        } else {
            setCart([...cart, { product_id: product.id, name: product.name, qty: 1, unit_cost: product.purchase_price || product.cost || 0 }]);
        }
        setSearchProduct('');
    };

    const updateCartItem = (productId, field, value) =>
        setCart(cart.map(i => i.product_id === productId ? { ...i, [field]: Number(value) || 0 } : i));

    const removeCartItem = (productId) => setCart(cart.filter(i => i.product_id !== productId));

    const handleCreatePO = async () => {
        if (!selectedSupplier) return alert('Please select a supplier');
        if (cart.length === 0) return alert('Please add items to the order');
        setSaving(true);
        try {
            const total = cart.reduce((s, i) => s + (i.qty * i.unit_cost), 0);
            await poService.createPurchaseOrder({ supplier_id: selectedSupplier, items: cart, status: 'Draft', total_amount: total }, businessId);
            fetchOrders(); setShowForm(false); setCart([]); setSelectedSupplier('');
        } catch (e) {
            console.error('Failed to create PO', e);
            alert(`Failed to create PO: ${e?.message || JSON.stringify(e)}`);
        }
        finally { setSaving(false); }
    };

    const handleUpdateStatus = async (order, newStatus) => {
        try { await poService.updatePOStatus(order.id, newStatus, order.items); fetchOrders(); }
        catch (e) { console.error('Failed to update status', e); }
    };

    const filteredSuggestions = products.filter(p =>
        p.name.toLowerCase().includes(searchProduct.toLowerCase()) ||
        p.sku?.toLowerCase().includes(searchProduct.toLowerCase())
    ).slice(0, 5);

    /* KPIs */
    const draftCount = orders.filter(o => o.status === 'Draft').length;
    const sentCount = orders.filter(o => o.status === 'Sent').length;
    const receivedCount = orders.filter(o => o.status === 'Received').length;
    const totalSpend = orders.filter(o => o.status === 'Received').reduce((s, o) => s + (o.total_amount || 0), 0);
    const cartTotal = cart.reduce((s, i) => s + (i.qty * i.unit_cost), 0);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '3rem' }}>

            {/* ── Premium Header ── */}
            <div style={{ background: 'linear-gradient(135deg, rgba(251,191,36,0.07), rgba(249,115,22,0.04))', border: '1px solid rgba(251,191,36,0.12)', borderRadius: '20px', padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'linear-gradient(135deg, #fbbf24, #f59e0b)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 16px rgba(251,191,36,0.3)' }}>
                        <ShoppingCart size={18} color="#000" strokeWidth={2.5} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '1.1rem', fontWeight: '900', margin: 0, color: '#fff', letterSpacing: '-0.02em' }}>Purchase Orders</h1>
                        <p style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', margin: 0, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{orders.length} Orders · Procurement</p>
                    </div>
                </div>
                <button onClick={() => { setShowForm(true); setCart([]); setSelectedSupplier(''); }} style={{ padding: '0.55rem 1rem', borderRadius: '12px', border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg, #fbbf24, #f59e0b)', color: '#000', fontWeight: '800', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.4rem', boxShadow: '0 4px 14px rgba(251,191,36,0.3)' }}>
                    <Plus size={15} /> New PO
                </button>
            </div>

            {/* ── KPI strip ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '0.55rem' }}>
                {[
                    { label: 'Drafts', val: draftCount, ...STATUS.Draft },
                    { label: 'Sent', val: sentCount, ...STATUS.Sent },
                    { label: 'Received', val: receivedCount, ...STATUS.Received },
                    { label: 'Spend', val: 'Rs ' + (totalSpend >= 1000 ? (totalSpend / 1000).toFixed(1) + 'K' : totalSpend.toLocaleString()), bg: 'rgba(251,191,36,0.08)', border: 'rgba(251,191,36,0.15)', color: '#fbbf24' },
                ].map(k => (
                    <div key={k.label} style={{ background: k.bg, border: `1px solid ${k.border}`, borderRadius: '14px', padding: '0.6rem 0.75rem' }}>
                        <div style={{ fontSize: '0.52rem', fontWeight: '800', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.2rem' }}>{k.label}</div>
                        <div style={{ fontSize: '1rem', fontWeight: '900', color: k.color, letterSpacing: '-0.02em' }}>{k.val}</div>
                    </div>
                ))}
            </div>

            {/* ── Desktop Table ── */}
            <div className="card desktop-only" style={{ padding: 0, overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                            {['Order ID', 'Supplier', 'Date', 'Items', 'Total', 'Status', 'Actions'].map(h => (
                                <th key={h} style={{ padding: '0.75rem 1rem', fontSize: '0.65rem', fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan="7" style={{ padding: '2rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>Loading...</td></tr>
                        ) : orders.length === 0 ? (
                            <tr><td colSpan="7" style={{ padding: '2rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>No purchase orders found.</td></tr>
                        ) : orders.map(o => (
                            <tr key={o.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                                <td style={{ padding: '0.75rem 1rem', fontSize: '0.72rem', fontWeight: '800', color: '#fbbf24', fontFamily: 'monospace' }}>#{o.id.substring(0, 8).toUpperCase()}</td>
                                <td style={{ padding: '0.75rem 1rem', fontSize: '0.8rem', fontWeight: '700', color: '#fff' }}>{o.suppliers?.name || 'Unknown'}</td>
                                <td style={{ padding: '0.75rem 1rem', fontSize: '0.72rem', color: 'rgba(255,255,255,0.4)', fontWeight: '600' }}>{new Date(o.created_at).toLocaleDateString()}</td>
                                <td style={{ padding: '0.75rem 1rem', fontSize: '0.72rem', color: 'rgba(255,255,255,0.5)', fontWeight: '600' }}>{o.items?.length || 0} items</td>
                                <td style={{ padding: '0.75rem 1rem', fontSize: '0.82rem', fontWeight: '800', color: '#fbbf24' }}>Rs {o.total_amount?.toLocaleString()}</td>
                                <td style={{ padding: '0.75rem 1rem' }}><StatusBadge status={o.status} /></td>
                                <td style={{ padding: '0.75rem 1rem' }}>
                                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                                        {o.status === 'Draft' && <button onClick={() => handleUpdateStatus(o, 'Sent')} style={{ padding: '0.25rem 0.6rem', borderRadius: '8px', border: '1px solid rgba(96,165,250,0.3)', background: 'rgba(96,165,250,0.08)', color: '#60a5fa', fontSize: '0.65rem', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Send size={11} /> Send</button>}
                                        {o.status === 'Sent' && <button onClick={() => handleUpdateStatus(o, 'Received')} style={{ padding: '0.25rem 0.6rem', borderRadius: '8px', border: '1px solid rgba(74,222,128,0.3)', background: 'rgba(74,222,128,0.08)', color: '#4ade80', fontSize: '0.65rem', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><CheckCircle size={11} /> Receive</button>}
                                        {o.status !== 'Received' && o.status !== 'Canceled' && <button onClick={() => handleUpdateStatus(o, 'Canceled')} style={{ padding: '0.3rem', borderRadius: '7px', border: '1px solid rgba(248,113,113,0.25)', background: 'rgba(248,113,113,0.08)', color: '#f87171', cursor: 'pointer', display: 'flex' }}><Trash2 size={13} /></button>}
                                        {o.status === 'Received' && <span style={{ fontSize: '0.65rem', color: '#4ade80', fontWeight: '700' }}>✓ Integrated</span>}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* ── Mobile Order Cards ── */}
            <div className="mobile-only">
                {loading ? (
                    <div style={{ textAlign: 'center', padding: '3rem', color: 'rgba(255,255,255,0.3)', fontSize: '0.82rem' }}>Loading purchase orders...</div>
                ) : orders.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.875rem' }}>
                        <div style={{ width: '54px', height: '54px', borderRadius: '15px', background: 'rgba(251,191,36,0.06)', border: '1px dashed rgba(251,191,36,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <ShoppingCart size={22} color="rgba(251,191,36,0.3)" />
                        </div>
                        <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.82rem', fontWeight: '600', margin: 0 }}>No purchase orders yet.</p>
                        <button onClick={() => { setShowForm(true); setCart([]); setSelectedSupplier(''); }} style={{ padding: '0.5rem 1.25rem', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #fbbf24, #f59e0b)', color: '#000', fontWeight: '700', fontSize: '0.75rem', cursor: 'pointer' }}>+ Create First PO</button>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                        {orders.map(o => {
                            const ss = STATUS[o.status] || STATUS.Draft;
                            return (
                                <div key={o.id} style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(251,191,36,0.08)', borderRadius: '18px', overflow: 'hidden' }}>
                                    {/* Top stripe */}
                                    <div style={{ height: '2px', background: `linear-gradient(90deg, ${ss.color}, transparent)` }} />
                                    <div style={{ padding: '0.875rem' }}>
                                        {/* Row 1: order ID + supplier + badge */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.65rem' }}>
                                            <div>
                                                <div style={{ fontSize: '0.65rem', fontWeight: '800', color: '#fbbf24', fontFamily: 'monospace', marginBottom: '2px' }}>#{o.id.substring(0, 8).toUpperCase()}</div>
                                                <div style={{ fontWeight: '800', fontSize: '0.9rem', color: '#fff' }}>{o.suppliers?.name || 'Unknown Supplier'}</div>
                                            </div>
                                            <StatusBadge status={o.status} />
                                        </div>

                                        {/* Row 2: stats */}
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '0.4rem', marginBottom: '0.65rem' }}>
                                            <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '8px', padding: '0.35rem 0.5rem' }}>
                                                <div style={{ fontSize: '0.5rem', fontWeight: '800', color: 'rgba(255,255,255,0.25)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Date</div>
                                                <div style={{ fontSize: '0.68rem', fontWeight: '800', color: 'rgba(255,255,255,0.5)' }}>{new Date(o.created_at).toLocaleDateString()}</div>
                                            </div>
                                            <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '8px', padding: '0.35rem 0.5rem' }}>
                                                <div style={{ fontSize: '0.5rem', fontWeight: '800', color: 'rgba(255,255,255,0.25)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Items</div>
                                                <div style={{ fontSize: '0.82rem', fontWeight: '900', color: '#fff' }}>{o.items?.length || 0}</div>
                                            </div>
                                            <div style={{ background: 'rgba(251,191,36,0.06)', border: '1px solid rgba(251,191,36,0.1)', borderRadius: '8px', padding: '0.35rem 0.5rem' }}>
                                                <div style={{ fontSize: '0.5rem', fontWeight: '800', color: 'rgba(251,191,36,0.4)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total</div>
                                                <div style={{ fontSize: '0.82rem', fontWeight: '900', color: '#fbbf24' }}>Rs {(o.total_amount || 0).toLocaleString()}</div>
                                            </div>
                                        </div>

                                        {/* Row 3: action buttons */}
                                        <div style={{ borderTop: '1px solid rgba(255,255,255,0.04)', paddingTop: '0.6rem', display: 'flex', gap: '0.4rem' }}>
                                            {o.status === 'Draft' && (
                                                <button onClick={() => handleUpdateStatus(o, 'Sent')} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', padding: '0.5rem', borderRadius: '10px', border: '1px solid rgba(96,165,250,0.25)', background: 'rgba(96,165,250,0.08)', color: '#60a5fa', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}>
                                                    <Send size={13} /> Send PO
                                                </button>
                                            )}
                                            {o.status === 'Sent' && (
                                                <button onClick={() => handleUpdateStatus(o, 'Received')} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', padding: '0.5rem', borderRadius: '10px', border: '1px solid rgba(74,222,128,0.25)', background: 'rgba(74,222,128,0.08)', color: '#4ade80', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}>
                                                    <CheckCircle size={13} /> Mark Received
                                                </button>
                                            )}
                                            {o.status === 'Received' && (
                                                <div style={{ flex: 1, textAlign: 'center', fontSize: '0.72rem', color: '#4ade80', fontWeight: '800', padding: '0.5rem' }}>✓ Stock Integrated</div>
                                            )}
                                            {o.status !== 'Received' && o.status !== 'Canceled' && (
                                                <button onClick={() => handleUpdateStatus(o, 'Canceled')} style={{ padding: '0.5rem 0.75rem', borderRadius: '10px', border: '1px solid rgba(248,113,113,0.2)', background: 'rgba(248,113,113,0.06)', color: '#f87171', cursor: 'pointer', display: 'flex' }}>
                                                    <Trash2 size={14} />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* ── Create PO Bottom Sheet ── */}
            {showForm && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(12px)', zIndex: 10000, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} onClick={e => e.target === e.currentTarget && setShowForm(false)}>
                    <div style={{ width: '100%', maxWidth: '560px', background: 'linear-gradient(145deg, #131a10, #0c1208)', border: '1px solid rgba(251,191,36,0.1)', borderRadius: '24px 24px 0 0', overflow: 'hidden', maxHeight: '92vh', display: 'flex', flexDirection: 'column' }}>

                        {/* Header */}
                        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'linear-gradient(90deg, rgba(251,191,36,0.06), transparent)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                <div style={{ width: '30px', height: '30px', borderRadius: '9px', background: 'linear-gradient(135deg, #fbbf24, #f59e0b)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <ShoppingCart size={15} color="#000" />
                                </div>
                                <h2 style={{ margin: 0, fontSize: '0.95rem', fontWeight: '900', color: '#fff' }}>New Purchase Order</h2>
                            </div>
                            <button onClick={() => setShowForm(false)} style={{ background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: '8px', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', padding: '0.35rem', display: 'flex' }}><X size={18} /></button>
                        </div>

                        {/* Scrollable body */}
                        <div style={{ padding: '1.25rem', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem' }}>

                            {/* Supplier select */}
                            <div>
                                <FL required>Supplier</FL>
                                <select value={selectedSupplier} onChange={e => setSelectedSupplier(e.target.value)} style={{ ...inputSt, appearance: 'auto' }}>
                                    <option value="">Select a Supplier</option>
                                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                </select>
                            </div>

                            {/* Product search */}
                            <div style={{ position: 'relative' }}>
                                <FL>Add Products</FL>
                                <div style={{ position: 'relative' }}>
                                    <Search size={14} style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.3)' }} />
                                    <input type="text" placeholder="Search inventory..." value={searchProduct} onChange={e => setSearchProduct(e.target.value)} style={{ ...inputSt, paddingLeft: '2.5rem' }} />
                                </div>
                                {searchProduct && filteredSuggestions.length > 0 && (
                                    <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: '#1a2415', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', zIndex: 10, overflow: 'hidden', boxShadow: '0 8px 24px rgba(0,0,0,0.5)' }}>
                                        {filteredSuggestions.map(p => (
                                            <div key={p.id} onClick={() => addToPOCart(p)} style={{ padding: '0.65rem 0.875rem', borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <span style={{ fontSize: '0.8rem', fontWeight: '700', color: '#fff' }}>{p.name}</span>
                                                <span style={{ fontSize: '0.62rem', color: '#fbbf24', fontWeight: '700' }}>Rs {(p.purchase_price || 0).toLocaleString()}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Cart items */}
                            {cart.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '1.5rem', background: 'rgba(255,255,255,0.02)', border: '1px dashed rgba(255,255,255,0.06)', borderRadius: '14px' }}>
                                    <Package size={22} color="rgba(255,255,255,0.1)" style={{ margin: '0 auto 0.5rem' }} />
                                    <p style={{ color: 'rgba(255,255,255,0.2)', fontSize: '0.75rem', fontWeight: '600', margin: 0 }}>No items added yet. Search above to add products.</p>
                                </div>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                    <div style={{ fontSize: '0.62rem', fontWeight: '800', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Order Items ({cart.length})</div>
                                    {cart.map(item => (
                                        <div key={item.product_id} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '12px', padding: '0.65rem 0.875rem' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                                                <span style={{ fontWeight: '700', fontSize: '0.8rem', color: '#fff', flex: 1 }}>{item.name}</span>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                                    <span style={{ fontSize: '0.8rem', fontWeight: '900', color: '#fbbf24' }}>Rs {(item.qty * item.unit_cost).toLocaleString()}</span>
                                                    <button onClick={() => removeCartItem(item.product_id)} style={{ background: 'rgba(248,113,113,0.1)', border: 'none', borderRadius: '6px', color: '#f87171', cursor: 'pointer', padding: '0.2rem', display: 'flex' }}><X size={12} /></button>
                                                </div>
                                            </div>
                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                                                <div>
                                                    <div style={{ fontSize: '0.5rem', fontWeight: '800', color: 'rgba(255,255,255,0.2)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.2rem' }}>Qty</div>
                                                    <input type="number" value={item.qty} onChange={e => updateCartItem(item.product_id, 'qty', e.target.value)} min="1" style={{ ...inputSt, padding: '0.4rem 0.6rem', fontSize: '0.8rem' }} />
                                                </div>
                                                <div>
                                                    <div style={{ fontSize: '0.5rem', fontWeight: '800', color: 'rgba(255,255,255,0.2)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.2rem' }}>Unit Cost</div>
                                                    <input type="number" value={item.unit_cost} onChange={e => updateCartItem(item.product_id, 'unit_cost', e.target.value)} min="0" style={{ ...inputSt, padding: '0.4rem 0.6rem', fontSize: '0.8rem' }} />
                                                </div>
                                            </div>
                                        </div>
                                    ))}

                                    {/* Total row */}
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0.875rem', background: 'rgba(251,191,36,0.06)', border: '1px solid rgba(251,191,36,0.15)', borderRadius: '11px' }}>
                                        <span style={{ fontSize: '0.75rem', fontWeight: '800', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Grand Total</span>
                                        <span style={{ fontSize: '1.05rem', fontWeight: '900', color: '#fbbf24' }}>Rs {cartTotal.toLocaleString()}</span>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div style={{ padding: '1rem 1.25rem', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', flexShrink: 0 }}>
                            <button onClick={() => setShowForm(false)} style={{ padding: '0.75rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.6)', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer' }}>Cancel</button>
                            <button onClick={handleCreatePO} disabled={saving} style={{ padding: '0.75rem', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #fbbf24, #f59e0b)', color: '#000', fontWeight: '800', fontSize: '0.82rem', cursor: saving ? 'not-allowed' : 'pointer', boxShadow: '0 4px 14px rgba(251,191,36,0.3)', opacity: saving ? 0.7 : 1 }}>
                                {saving ? 'Creating...' : '+ Create PO'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PurchaseOrders;
