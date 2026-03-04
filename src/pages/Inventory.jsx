import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Search, Plus, Edit, Trash2, Eye, X, Upload, Package, Tag, AlertTriangle, BarChart2, ArrowLeft, Save } from 'lucide-react';
import { inventoryService } from '../services/inventoryService';
import { supplierService } from '../services/supplierService';
import { useAuth } from '../AuthContext';

/* ── helpers ── */
const getStatusStyle = (status) => {
    switch (status) {
        case 'In Stock': return { bg: 'rgba(74,222,128,0.12)', border: 'rgba(74,222,128,0.25)', color: '#4ade80' };
        case 'Low Stock': return { bg: 'rgba(251,191,36,0.12)', border: 'rgba(251,191,36,0.25)', color: '#fbbf24' };
        case 'Out of Stock': return { bg: 'rgba(248,113,113,0.12)', border: 'rgba(248,113,113,0.25)', color: '#f87171' };
        default: return { bg: 'rgba(255,255,255,0.06)', border: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.5)' };
    }
};

const StatusBadge = ({ status }) => {
    const s = getStatusStyle(status);
    return (
        <span style={{ padding: '0.15rem 0.5rem', borderRadius: '8px', fontSize: '0.6rem', fontWeight: '800', background: s.bg, border: `1px solid ${s.border}`, color: s.color, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{status || 'Unknown'}</span>
    );
};

const FL = ({ children, required }) => (
    <label style={{ display: 'block', fontSize: '0.62rem', fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '0.4rem' }}>
        {children}{required && <span style={{ color: '#f87171', marginLeft: '2px' }}>*</span>}
    </label>
);

const inputSt = {
    width: '100%', padding: '0.6rem 0.75rem', background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.08)', borderRadius: '11px', color: '#fff',
    fontSize: '0.82rem', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box',
};

const EMPTY_FORM = { name: '', category: '', sku: '', purchase_price: 0, sale_price: 0, stock: 0, min_stock_level: 5, unit: 'pcs', status: 'In Stock', image_url: '', supplier_id: '' };

const Inventory = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [showForm, setShowForm] = useState(false);
    const [products, setProducts] = useState([]);
    const [suppliers, setSuppliers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [viewProduct, setViewProduct] = useState(null);
    const { businessId } = useAuth();
    const [searchQuery, setSearchQuery] = useState('');
    const [filterCategory, setFilterCategory] = useState('');
    const [filterLowStock, setFilterLowStock] = useState(false);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

    useEffect(() => {
        const onResize = () => setIsMobile(window.innerWidth < 768);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    useEffect(() => {
        if (businessId) { fetchProducts(); fetchSuppliers(); }
    }, [businessId]);

    useEffect(() => {
        const p = new URLSearchParams(location.search);
        if (p.get('action') === 'add') {
            setFormData(EMPTY_FORM); setShowForm(true);
            navigate(location.pathname, { replace: true });
        }
    }, [location.search]);

    const fetchProducts = async () => {
        try { setProducts(await inventoryService.getProducts(businessId)); }
        catch (e) { console.error('Failed to fetch products', e); }
        finally { setLoading(false); }
    };

    const fetchSuppliers = async () => {
        try { setSuppliers(await supplierService.getSuppliers(businessId)); }
        catch (e) { console.error('Failed to fetch suppliers', e); }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleEditProduct = (product) => {
        setFormData({ ...product, image_url: product.image_url || '' });
        setShowForm(true);
    };

    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onloadend = () => setFormData(prev => ({ ...prev, image_url: reader.result }));
        reader.readAsDataURL(file);
    };

    const handleSaveProduct = async () => {
        if (!formData.name) return alert('Product name is required');
        setSaving(true);
        try {
            const payload = { name: formData.name, category: formData.category, sku: formData.sku, purchase_price: Number(formData.purchase_price) || 0, sale_price: Number(formData.sale_price) || 0, stock: Number(formData.stock) || 0, min_stock_level: Number(formData.min_stock_level) || 5, unit: formData.unit || 'pcs', status: formData.status, image_url: formData.image_url, supplier_id: formData.supplier_id || null };
            if (formData.id) {
                const updated = await inventoryService.updateProduct(formData.id, payload);
                setProducts(products.map(p => p.id === formData.id ? updated : p));
            } else {
                const newP = await inventoryService.addProduct(payload, businessId);
                setProducts([newP, ...products]);
            }
            setShowForm(false); setFormData(EMPTY_FORM);
        } catch (e) { console.error('Failed to save product:', e); alert('Failed to save product.'); }
        finally { setSaving(false); }
    };

    const handleDeleteProduct = async (id) => {
        if (!window.confirm('Delete this product?')) return;
        try { await inventoryService.deleteProduct(id); setProducts(products.filter(p => p.id !== id)); }
        catch (e) { console.error('Failed to delete', e); alert('Failed to delete product.'); }
    };

    const categories = useMemo(() => Array.from(new Set(products.map(p => p.category).filter(Boolean))).sort(), [products]);

    const filteredProducts = products.filter(p => {
        const q = searchQuery.toLowerCase();
        return (p.name?.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q))
            && (filterCategory === '' || p.category === filterCategory)
            && (filterLowStock ? p.stock <= 5 : true);
    });

    /* ── KPIs ── */
    const inStock = products.filter(p => p.status === 'In Stock').length;
    const lowStock = products.filter(p => p.stock <= (p.min_stock_level || 5)).length;
    const outStock = products.filter(p => p.status === 'Out of Stock').length;
    const totalVal = products.reduce((a, p) => a + (p.sale_price || 0) * (p.stock || 0), 0);

    /* ── Product image ── */
    const ProductImg = ({ url, name, size = 44 }) => (
        <div style={{ width: size + 'px', height: size + 'px', borderRadius: '11px', background: 'rgba(163,230,53,0.08)', border: '1px solid rgba(163,230,53,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
            {url
                ? <img src={url} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : <Package size={Math.floor(size * 0.44)} color="rgba(163,230,53,0.4)" />}
        </div>
    );

    /* ──────── FORM VIEW ──────── */
    if (showForm) return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '3rem' }}>
            {/* Back header */}
            <div style={{ background: 'linear-gradient(135deg, rgba(163,230,53,0.07), rgba(74,222,128,0.03))', border: '1px solid rgba(163,230,53,0.1)', borderRadius: '20px', padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <button onClick={() => setShowForm(false)} style={{ background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: '9px', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', padding: '0.4rem', display: 'flex' }}><ArrowLeft size={18} /></button>
                    <div>
                        <h1 style={{ fontSize: '1rem', fontWeight: '900', margin: 0, color: '#fff', letterSpacing: '-0.02em' }}>{formData.id ? 'Edit Product' : 'Add New Product'}</h1>
                        <p style={{ fontSize: '0.62rem', color: 'rgba(255,255,255,0.35)', margin: 0, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Inventory · Products</p>
                    </div>
                </div>
                <button onClick={handleSaveProduct} disabled={saving} style={{ padding: '0.55rem 1rem', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #bdf44a, #4ade80)', color: '#000', fontWeight: '800', fontSize: '0.75rem', cursor: saving ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '0.35rem', boxShadow: '0 4px 12px rgba(163,230,53,0.3)' }}>
                    <Save size={14} />{saving ? 'Saving...' : formData.id ? 'Update' : 'Save'}
                </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '1rem' }}>
                {/* Left */}
                <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '18px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                    <div style={{ fontSize: '0.65rem', fontWeight: '800', color: 'rgba(163,230,53,0.6)', textTransform: 'uppercase', letterSpacing: '0.8px', borderBottom: '1px solid rgba(255,255,255,0.04)', paddingBottom: '0.5rem' }}>Basic Info</div>
                    <div><FL required>Product Name</FL><input name="name" style={inputSt} placeholder="e.g. Mechanical Keyboard" value={formData.name} onChange={handleInputChange} /></div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                        <div>
                            <FL>Category</FL>
                            <input name="category" style={inputSt} list="cat-opts" placeholder="e.g. Electronics" value={formData.category} onChange={handleInputChange} />
                            <datalist id="cat-opts">{categories.map(c => <option key={c} value={c} />)}</datalist>
                        </div>
                        <div>
                            <FL>Supplier</FL>
                            <select name="supplier_id" style={{ ...inputSt, appearance: 'auto' }} value={formData.supplier_id || ''} onChange={handleInputChange}>
                                <option value="">Select (Optional)</option>
                                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                        </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                        <div><FL>SKU / Barcode</FL><input name="sku" style={inputSt} placeholder="Scan or type..." value={formData.sku} onChange={handleInputChange} /></div>
                        <div><FL>Unit</FL><input name="unit" style={inputSt} placeholder="pcs / kg / box" value={formData.unit} onChange={handleInputChange} /></div>
                    </div>
                </div>

                {/* Right */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '18px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                        <div style={{ fontSize: '0.65rem', fontWeight: '800', color: 'rgba(163,230,53,0.6)', textTransform: 'uppercase', letterSpacing: '0.8px', borderBottom: '1px solid rgba(255,255,255,0.04)', paddingBottom: '0.5rem' }}>Pricing & Stock</div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                            <div><FL>Purchase Price</FL><input type="number" name="purchase_price" style={inputSt} placeholder="0.00" value={formData.purchase_price} onChange={handleInputChange} /></div>
                            <div><FL>Selling Price</FL><input type="number" name="sale_price" style={inputSt} placeholder="0.00" value={formData.sale_price} onChange={handleInputChange} /></div>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                            <div><FL>Stock Qty</FL><input type="number" name="stock" style={inputSt} placeholder="0" value={formData.stock} onChange={handleInputChange} /></div>
                            <div><FL>Min Level</FL><input type="number" name="min_stock_level" style={inputSt} placeholder="5" value={formData.min_stock_level} onChange={handleInputChange} /></div>
                        </div>
                    </div>

                    {/* Image upload */}
                    <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '18px', padding: '1.25rem' }}>
                        <div style={{ fontSize: '0.65rem', fontWeight: '800', color: 'rgba(163,230,53,0.6)', textTransform: 'uppercase', letterSpacing: '0.8px', borderBottom: '1px solid rgba(255,255,255,0.04)', paddingBottom: '0.5rem', marginBottom: '0.75rem' }}>Product Image</div>
                        <input type="file" id="productImageUpload" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
                        <div onClick={() => document.getElementById('productImageUpload').click()} style={{ border: '1.5px dashed rgba(163,230,53,0.2)', borderRadius: '14px', cursor: 'pointer', overflow: 'hidden', minHeight: '120px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(163,230,53,0.02)', position: 'relative' }}>
                            {formData.image_url ? (
                                <>
                                    <img src={formData.image_url} alt="Preview" style={{ width: '100%', height: '120px', objectFit: 'contain', background: 'rgba(255,255,255,0.04)' }} />
                                    <button onClick={e => { e.stopPropagation(); setFormData(p => ({ ...p, image_url: '' })); }} style={{ position: 'absolute', top: '0.5rem', right: '0.5rem', background: 'rgba(0,0,0,0.6)', border: 'none', borderRadius: '50%', color: '#f87171', cursor: 'pointer', padding: '0.25rem', display: 'flex' }}><X size={14} /></button>
                                </>
                            ) : (
                                <div style={{ textAlign: 'center', padding: '1.5rem' }}>
                                    <Upload size={22} color="rgba(163,230,53,0.4)" style={{ margin: '0 auto 0.4rem' }} />
                                    <p style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.3)', margin: 0, fontWeight: '600' }}>Click to upload image</p>
                                    <p style={{ fontSize: '0.62rem', color: 'rgba(255,255,255,0.18)', margin: '0.2rem 0 0' }}>PNG, JPG, SVG (max 2MB)</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Bottom save row */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', maxWidth: '420px' }}>
                <button onClick={() => setShowForm(false)} style={{ padding: '0.75rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.6)', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer' }}>Cancel</button>
                <button onClick={handleSaveProduct} disabled={saving} style={{ padding: '0.75rem', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #bdf44a, #4ade80)', color: '#000', fontWeight: '800', fontSize: '0.82rem', cursor: saving ? 'not-allowed' : 'pointer', boxShadow: '0 4px 14px rgba(163,230,53,0.3)' }}>
                    {saving ? 'Saving...' : formData.id ? '✓ Update Product' : '+ Save Product'}
                </button>
            </div>
        </div>
    );

    /* ──────── LIST VIEW ──────── */
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '3rem' }}>

            {/* ── Premium Header ── */}
            <div style={{ background: 'linear-gradient(135deg, rgba(163,230,53,0.07), rgba(74,222,128,0.03))', border: '1px solid rgba(163,230,53,0.1)', borderRadius: '20px', padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'linear-gradient(135deg, #bdf44a, #4ade80)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 16px rgba(163,230,53,0.3)' }}>
                        <Package size={18} color="#000" strokeWidth={2.5} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '1.1rem', fontWeight: '900', margin: 0, color: '#fff', letterSpacing: '-0.02em' }}>Inventory</h1>
                        <p style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', margin: 0, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{products.length} Products · Stock Tracking</p>
                    </div>
                </div>
                <button onClick={() => { setFormData(EMPTY_FORM); setShowForm(true); }} style={{ padding: '0.55rem 1rem', borderRadius: '12px', border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg, #bdf44a, #4ade80)', color: '#000', fontWeight: '800', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.4rem', boxShadow: '0 4px 14px rgba(163,230,53,0.3)' }}>
                    <Plus size={15} /> Add Product
                </button>
            </div>

            {/* ── KPI mini strip ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '0.55rem' }}>
                {[
                    { label: 'In Stock', val: inStock, color: '#4ade80', bg: 'rgba(74,222,128,0.08)', border: 'rgba(74,222,128,0.15)' },
                    { label: 'Low Stock', val: lowStock, color: '#fbbf24', bg: 'rgba(251,191,36,0.08)', border: 'rgba(251,191,36,0.15)' },
                    { label: 'Out', val: outStock, color: '#f87171', bg: 'rgba(248,113,113,0.08)', border: 'rgba(248,113,113,0.15)' },
                    { label: 'Value', val: 'Rs ' + (totalVal >= 1000 ? (totalVal / 1000).toFixed(1) + 'K' : totalVal.toLocaleString()), color: '#60a5fa', bg: 'rgba(96,165,250,0.08)', border: 'rgba(96,165,250,0.15)' },
                ].map(k => (
                    <div key={k.label} style={{ background: k.bg, border: `1px solid ${k.border}`, borderRadius: '14px', padding: '0.6rem 0.75rem' }}>
                        <div style={{ fontSize: '0.52rem', fontWeight: '800', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.25rem' }}>{k.label}</div>
                        <div style={{ fontSize: '1rem', fontWeight: '900', color: k.color, letterSpacing: '-0.02em' }}>{k.val}</div>
                    </div>
                ))}
            </div>

            {/* ── Search + Filters ── */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {/* Search */}
                <div style={{ position: 'relative' }}>
                    <Search size={15} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.3)' }} />
                    <input type="text" placeholder="Search products or SKU..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{ width: '100%', boxSizing: 'border-box', padding: '0.75rem 1rem 0.75rem 2.6rem', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '13px', color: '#fff', fontSize: '0.82rem', outline: 'none', fontFamily: 'inherit' }} />
                </div>
                {/* Filter row */}
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} style={{ flex: 1, padding: '0.5rem 0.75rem', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '11px', color: 'rgba(255,255,255,0.6)', fontSize: '0.75rem', fontWeight: '700', outline: 'none', fontFamily: 'inherit', appearance: 'auto' }}>
                        <option value="">All Categories</option>
                        {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <button onClick={() => setFilterLowStock(!filterLowStock)} style={{ padding: '0.5rem 0.875rem', borderRadius: '11px', border: `1px solid ${filterLowStock ? 'rgba(251,191,36,0.4)' : 'rgba(255,255,255,0.07)'}`, background: filterLowStock ? 'rgba(251,191,36,0.1)' : 'rgba(255,255,255,0.03)', color: filterLowStock ? '#fbbf24' : 'rgba(255,255,255,0.45)', fontWeight: '700', fontSize: '0.72rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem', whiteSpace: 'nowrap' }}>
                        <AlertTriangle size={13} /> Low Stock
                    </button>
                </div>
            </div>

            {/* ── Desktop Table ── */}
            <div className="card desktop-only" style={{ padding: 0, overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                            {['Product', 'SKU', 'Category', 'Cost', 'Price', 'Stock', 'Status', 'Actions'].map(h => (
                                <th key={h} style={{ padding: '0.75rem 1rem', fontSize: '0.65rem', fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan="8" style={{ padding: '2rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>Loading inventory...</td></tr>
                        ) : filteredProducts.length === 0 ? (
                            <tr><td colSpan="8" style={{ padding: '2rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>No products found.</td></tr>
                        ) : filteredProducts.map(p => (
                            <tr key={p.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer' }} onClick={() => setViewProduct(p)}>
                                <td style={{ padding: '0.75rem 1rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                                        <ProductImg url={p.image_url} name={p.name} size={36} />
                                        <span style={{ fontWeight: '700', fontSize: '0.82rem', color: '#fff' }}>{p.name}</span>
                                    </div>
                                </td>
                                <td style={{ padding: '0.75rem 1rem', fontSize: '0.72rem', color: 'rgba(255,255,255,0.35)', fontWeight: '600' }}>{p.sku || '—'}</td>
                                <td style={{ padding: '0.75rem 1rem' }}>
                                    {p.category ? <span style={{ padding: '0.15rem 0.45rem', background: 'rgba(96,165,250,0.1)', border: '1px solid rgba(96,165,250,0.2)', borderRadius: '7px', fontSize: '0.65rem', fontWeight: '700', color: '#60a5fa' }}>{p.category}</span> : <span style={{ color: 'rgba(255,255,255,0.2)', fontSize: '0.72rem' }}>—</span>}
                                </td>
                                <td style={{ padding: '0.75rem 1rem', fontSize: '0.78rem', color: 'rgba(255,255,255,0.45)', fontWeight: '600' }}>Rs {(p.purchase_price || p.cost || 0).toLocaleString()}</td>
                                <td style={{ padding: '0.75rem 1rem', fontSize: '0.82rem', color: '#bdf44a', fontWeight: '800' }}>Rs {(p.sale_price || p.price || 0).toLocaleString()}</td>
                                <td style={{ padding: '0.75rem 1rem', fontSize: '0.82rem', color: p.stock <= (p.min_stock_level || 5) ? '#fbbf24' : '#fff', fontWeight: '700' }}>{p.stock} <span style={{ fontSize: '0.62rem', color: 'rgba(255,255,255,0.3)' }}>{p.unit}</span></td>
                                <td style={{ padding: '0.75rem 1rem' }}><StatusBadge status={p.status} /></td>
                                <td style={{ padding: '0.75rem 1rem' }}>
                                    <div style={{ display: 'flex', gap: '0.3rem' }} onClick={e => e.stopPropagation()}>
                                        <button onClick={() => handleEditProduct(p)} style={{ background: 'rgba(96,165,250,0.1)', border: '1px solid rgba(96,165,250,0.2)', borderRadius: '7px', color: '#60a5fa', cursor: 'pointer', padding: '0.3rem', display: 'flex' }}><Edit size={14} /></button>
                                        <button onClick={() => handleDeleteProduct(p.id)} style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.2)', borderRadius: '7px', color: '#f87171', cursor: 'pointer', padding: '0.3rem', display: 'flex' }}><Trash2 size={14} /></button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* ── Mobile Cards ── */}
            <div className="mobile-only">
                {loading ? (
                    <div style={{ textAlign: 'center', padding: '3rem', color: 'rgba(255,255,255,0.3)', fontSize: '0.82rem' }}>Loading inventory...</div>
                ) : filteredProducts.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ width: '52px', height: '52px', borderRadius: '14px', background: 'rgba(163,230,53,0.06)', border: '1px dashed rgba(163,230,53,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Package size={22} color="rgba(163,230,53,0.3)" />
                        </div>
                        <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.8rem', fontWeight: '600', margin: 0 }}>No products found.</p>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                        {filteredProducts.map(p => {
                            const ss = getStatusStyle(p.status);
                            const isLow = p.stock <= (p.min_stock_level || 5);
                            return (
                                <div key={p.id} onClick={() => setViewProduct(p)} style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(163,230,53,0.08)', borderRadius: '18px', overflow: 'hidden', cursor: 'pointer', position: 'relative' }}>
                                    {/* top stripe based on status */}
                                    <div style={{ height: '2px', background: `linear-gradient(90deg, ${ss.color}, transparent)` }} />
                                    <div style={{ padding: '0.875rem' }}>
                                        {/* Row 1: image + name + badge */}
                                        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.65rem' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flex: 1, minWidth: 0 }}>
                                                <ProductImg url={p.image_url} name={p.name} size={44} />
                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                    <div style={{ fontWeight: '800', fontSize: '0.88rem', color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</div>
                                                    <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.3)', fontWeight: '600', marginTop: '1px' }}>{p.sku || 'No SKU'} {p.category && `· ${p.category}`}</div>
                                                </div>
                                            </div>
                                            <StatusBadge status={p.status} />
                                        </div>

                                        {/* Row 2: stat pills */}
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '0.4rem', marginBottom: '0.65rem' }}>
                                            <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '9px', padding: '0.35rem 0.5rem' }}>
                                                <div style={{ fontSize: '0.5rem', fontWeight: '800', color: 'rgba(255,255,255,0.25)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Stock</div>
                                                <div style={{ fontSize: '0.88rem', fontWeight: '900', color: isLow ? '#fbbf24' : '#fff' }}>{p.stock} <span style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.3)' }}>{p.unit}</span></div>
                                            </div>
                                            <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '9px', padding: '0.35rem 0.5rem' }}>
                                                <div style={{ fontSize: '0.5rem', fontWeight: '800', color: 'rgba(255,255,255,0.25)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Cost</div>
                                                <div style={{ fontSize: '0.82rem', fontWeight: '800', color: 'rgba(255,255,255,0.5)' }}>Rs {(p.purchase_price || 0).toLocaleString()}</div>
                                            </div>
                                            <div style={{ background: 'rgba(163,230,53,0.05)', border: '1px solid rgba(163,230,53,0.1)', borderRadius: '9px', padding: '0.35rem 0.5rem' }}>
                                                <div style={{ fontSize: '0.5rem', fontWeight: '800', color: 'rgba(163,230,53,0.4)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Price</div>
                                                <div style={{ fontSize: '0.88rem', fontWeight: '900', color: '#bdf44a' }}>Rs {(p.sale_price || 0).toLocaleString()}</div>
                                            </div>
                                        </div>

                                        {/* Row 3: action buttons */}
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem', borderTop: '1px solid rgba(255,255,255,0.04)', paddingTop: '0.6rem' }} onClick={e => e.stopPropagation()}>
                                            <button onClick={() => handleEditProduct(p)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', padding: '0.55rem', borderRadius: '10px', border: '1px solid rgba(96,165,250,0.2)', background: 'rgba(96,165,250,0.06)', color: '#60a5fa', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}>
                                                <Edit size={13} /> Edit
                                            </button>
                                            <button onClick={() => handleDeleteProduct(p.id)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', padding: '0.55rem', borderRadius: '10px', border: '1px solid rgba(248,113,113,0.2)', background: 'rgba(248,113,113,0.06)', color: '#f87171', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}>
                                                <Trash2 size={13} /> Delete
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* ── View Product Modal ── */}
            {viewProduct && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(12px)', zIndex: 10000, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} onClick={e => e.target === e.currentTarget && setViewProduct(null)}>
                    <div style={{ width: '100%', maxWidth: '520px', background: 'linear-gradient(145deg, #141c14, #0d1510)', border: '1px solid rgba(163,230,53,0.1)', borderRadius: '24px 24px 0 0', overflow: 'hidden' }}>
                        {/* Modal header */}
                        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'linear-gradient(90deg, rgba(163,230,53,0.05), transparent)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                <ProductImg url={viewProduct.image_url} name={viewProduct.name} size={30} />
                                <div>
                                    <h2 style={{ margin: 0, fontSize: '0.92rem', fontWeight: '900', color: '#fff' }}>{viewProduct.name}</h2>
                                    <StatusBadge status={viewProduct.status} />
                                </div>
                            </div>
                            <button onClick={() => setViewProduct(null)} style={{ background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: '8px', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', padding: '0.35rem', display: 'flex' }}><X size={18} /></button>
                        </div>
                        <div style={{ padding: '1.25rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                            {[
                                { label: 'SKU', val: viewProduct.sku || 'N/A' },
                                { label: 'Category', val: viewProduct.category || 'N/A' },
                                { label: 'Purchase Price', val: `Rs ${(viewProduct.purchase_price || 0).toLocaleString()}` },
                                { label: 'Sale Price', val: `Rs ${(viewProduct.sale_price || 0).toLocaleString()}`, color: '#bdf44a' },
                                { label: 'Current Stock', val: `${viewProduct.stock} ${viewProduct.unit || ''}` },
                                { label: 'Min Level', val: viewProduct.min_stock_level || 5 },
                            ].map(f => (
                                <div key={f.label} style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '12px', padding: '0.65rem 0.875rem' }}>
                                    <div style={{ fontSize: '0.55rem', fontWeight: '800', color: 'rgba(255,255,255,0.25)', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '0.25rem' }}>{f.label}</div>
                                    <div style={{ fontSize: '0.88rem', fontWeight: '800', color: f.color || '#fff' }}>{f.val}</div>
                                </div>
                            ))}
                        </div>
                        <div style={{ padding: '0 1.25rem 1.25rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                            <button onClick={() => { setViewProduct(null); handleEditProduct(viewProduct); }} style={{ padding: '0.75rem', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #bdf44a, #4ade80)', color: '#000', fontWeight: '800', fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' }}>
                                <Edit size={14} /> Edit Product
                            </button>
                            <button onClick={() => setViewProduct(null)} style={{ padding: '0.75rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.6)', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer' }}>Close</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Inventory;
