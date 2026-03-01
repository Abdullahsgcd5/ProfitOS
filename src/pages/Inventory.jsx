import React, { useState, useEffect } from 'react';
import { Search, Filter, Plus, Edit, Trash2, Eye, MoreVertical, X, Upload } from 'lucide-react';
import { inventoryService } from '../services/inventoryService';
import { useAuth } from '../AuthContext';

const Inventory = () => {
    const [showForm, setShowForm] = useState(false);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState({
        name: '', category: '', sku: '', purchase_price: 0, sale_price: 0, stock: 0, status: 'In Stock', image_url: ''
    });

    const [viewProduct, setViewProduct] = useState(null);
    const { businessId } = useAuth();

    // Filters
    const [searchQuery, setSearchQuery] = useState('');
    const [filterCategory, setFilterCategory] = useState('');
    const [filterLowStock, setFilterLowStock] = useState(false);

    useEffect(() => {
        if (businessId) {
            fetchProducts();
        }
    }, [businessId]);

    const fetchProducts = async () => {
        try {
            const data = await inventoryService.getProducts(businessId);
            setProducts(data);
        } catch (error) {
            console.error("Failed to fetch products", error);
        } finally {
            setLoading(false);
        }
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
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setFormData(prev => ({ ...prev, image_url: reader.result }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSaveProduct = async () => {
        if (!formData.name) return alert('Product name is required');

        setSaving(true);
        try {
            const productToSave = {
                name: formData.name,
                category: formData.category,
                sku: formData.sku,
                purchase_price: Number(formData.purchase_price) || 0,
                sale_price: Number(formData.sale_price) || 0,
                stock: Number(formData.stock) || 0,
                status: formData.status,
                image_url: formData.image_url
            };

            if (formData.id) {
                const updated = await inventoryService.updateProduct(formData.id, productToSave);
                setProducts(products.map(p => p.id === formData.id ? updated : p));
            } else {
                const newProduct = await inventoryService.addProduct(productToSave, businessId);
                setProducts([newProduct, ...products]);
            }

            setShowForm(false);
            setFormData({ name: '', category: '', sku: '', purchase_price: 0, sale_price: 0, stock: 0, status: 'In Stock' });
        } catch (error) {
            console.error('Failed to save product:', error);
            alert('Failed to save product.');
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteProduct = async (id) => {
        if (!window.confirm("Are you sure you want to delete this product?")) return;

        try {
            await inventoryService.deleteProduct(id);
            setProducts(products.filter(p => p.id !== id));
        } catch (error) {
            console.error("Failed to delete product", error);
            alert("Failed to delete product.");
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'In Stock': return 'var(--color-success)';
            case 'Low Stock': return 'var(--color-warning)';
            case 'Out of Stock': return 'var(--color-danger)';
            default: return 'var(--color-text-muted)';
        }
    };

    const categories = ['Electronics', 'Furniture', 'Accessories']; // Or derive dynamically from products

    // Derived State
    const filteredProducts = products.filter(p => {
        const matchesSearch = p.name?.toLowerCase().includes(searchQuery.toLowerCase()) || p.sku?.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCategory = filterCategory === '' || p.category === filterCategory;
        const matchesLowStock = filterLowStock ? p.stock <= 5 : true;
        return matchesSearch && matchesCategory && matchesLowStock;
    });

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '2rem' }}>

            {/* Header and Actions */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Inventory Management</h1>

                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                    <div style={{ position: 'relative' }}>
                        <Search size={18} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--color-text-muted)' }} />
                        <input
                            type="text"
                            placeholder="Search products..."
                            className="input"
                            style={{ paddingLeft: '2.5rem', width: '250px' }}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>

                    <select
                        className="btn btn-secondary"
                        value={filterCategory}
                        onChange={(e) => setFilterCategory(e.target.value)}
                        style={{ appearance: 'auto', paddingRight: '2rem' }}
                    >
                        <option value="">All Categories</option>
                        {categories.map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                        ))}
                    </select>

                    <button
                        className={`btn ${filterLowStock ? 'btn-warning' : 'btn-secondary'}`}
                        onClick={() => setFilterLowStock(!filterLowStock)}
                        style={filterLowStock ? { backgroundColor: 'rgba(245, 158, 11, 0.1)', color: 'var(--color-warning)', borderColor: 'var(--color-warning)' } : {}}
                    >
                        Low Stock
                    </button>

                    <button className="btn btn-primary" onClick={() => {
                        setFormData({ name: '', category: '', sku: '', purchase_price: 0, sale_price: 0, stock: 0, status: 'In Stock', image_url: '' });
                        setShowForm(true);
                    }}>
                        <Plus size={18} /> Add Product
                    </button>
                </div>
            </div>

            {/* Main Table */}
            {!showForm ? (
                <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                            <tr style={{ backgroundColor: 'var(--color-bg)', borderBottom: '1px solid var(--color-border)' }}>
                                <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Image</th>
                                <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Product Name</th>
                                <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>SKU</th>
                                <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Category</th>
                                <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Cost</th>
                                <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Price</th>
                                <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Stock</th>
                                <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Status</th>
                                <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem', textAlign: 'center' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="9" style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                                        Loading inventory from database...
                                    </td>
                                </tr>
                            ) : products.length === 0 ? (
                                <tr>
                                    <td colSpan="9" style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                                        No products found. Please add a product or run the dummy data SQL script.
                                    </td>
                                </tr>
                            ) : filteredProducts.map((product) => (
                                <tr key={product.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                                    <td style={{ padding: '1rem' }}>
                                        <div style={{ width: '40px', height: '40px', backgroundColor: 'var(--color-bg)', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-muted)', overflow: 'hidden' }}>
                                            {product.image_url ? (
                                                <img src={product.image_url} alt="Product" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            ) : (
                                                'Img'
                                            )}
                                        </div>
                                    </td>
                                    <td style={{ padding: '1rem', fontWeight: '500' }}>{product.name}</td>
                                    <td style={{ padding: '1rem', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>{product.sku}</td>
                                    <td style={{ padding: '1rem' }}>
                                        <span style={{ backgroundColor: 'var(--color-bg)', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.875rem' }}>
                                            {product.category}
                                        </span>
                                    </td>
                                    <td style={{ padding: '1rem', fontSize: '0.875rem' }}>Rs {(product.purchase_price || product.cost || 0).toLocaleString()}</td>
                                    <td style={{ padding: '1rem', fontSize: '0.875rem', fontWeight: '600' }}>Rs {(product.sale_price || product.price || 0).toLocaleString()}</td>
                                    <td style={{ padding: '1rem' }}>{product.stock}</td>
                                    <td style={{ padding: '1rem' }}>
                                        <span style={{
                                            color: getStatusColor(product.status),
                                            backgroundColor: `${String(getStatusColor(product.status)).replace('rgb', 'rgba').replace('var(--color-', '').replace(')', '')}1A`,
                                            padding: '0.25rem 0.5rem',
                                            borderRadius: 'var(--radius-full)',
                                            fontSize: '0.75rem',
                                            fontWeight: '600',
                                            border: `1px solid ${getStatusColor(product.status)}`
                                        }}>
                                            {product.status || 'Unknown'}
                                        </span>
                                    </td>
                                    <td style={{ padding: '1rem', display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                                        <button onClick={() => setViewProduct(product)} style={{ background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer' }}><Eye size={18} /></button>
                                        <button onClick={() => handleEditProduct(product)} style={{ background: 'none', border: 'none', color: 'var(--color-info)', cursor: 'pointer' }}><Edit size={18} /></button>
                                        <button
                                            style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer' }}
                                            onClick={() => handleDeleteProduct(product.id)}
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                /* Add/Edit Product Form */
                <div className="card" style={{ position: 'relative' }}>
                    <button
                        style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'none', border: 'none', color: 'var(--color-text-muted)' }}
                        onClick={() => setShowForm(false)}
                    >
                        <X size={24} />
                    </button>

                    <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>{formData.id ? 'Edit Product' : 'Add New Product'}</h2>

                    <div style={{ display: 'grid', gridTemplateColumns: window.innerWidth < 768 ? '1fr' : '1fr 1fr', gap: '2rem' }}>

                        {/* Left Column */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Product Name</label>
                                <input type="text" className="input" placeholder="Enter product name" name="name" value={formData.name} onChange={handleInputChange} />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Category</label>
                                    <select className="input" style={{ appearance: 'auto' }} name="category" value={formData.category} onChange={handleInputChange}>
                                        <option value="">Select Category</option>
                                        <option value="Electronics">Electronics</option>
                                        <option value="Furniture">Furniture</option>
                                        <option value="Accessories">Accessories</option>
                                    </select>
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Supplier</label>
                                    <select className="input" style={{ appearance: 'auto' }}>
                                        <option>Select Supplier</option>
                                        <option>Supplier A</option>
                                    </select>
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>SKU (Auto/Manual)</label>
                                    <input type="text" className="input" placeholder="e.g. PRD-001" name="sku" value={formData.sku} onChange={handleInputChange} />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Barcode</label>
                                    <input type="text" className="input" placeholder="Scan or enter barcode" />
                                </div>
                            </div>
                        </div>

                        {/* Right Column */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Purchase Price (Cost)</label>
                                    <input type="number" className="input" placeholder="0.00" name="purchase_price" value={formData.purchase_price} onChange={handleInputChange} />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Selling Price</label>
                                    <input type="number" className="input" placeholder="0.00" name="sale_price" value={formData.sale_price} onChange={handleInputChange} />
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Stock Quantity</label>
                                    <input type="number" className="input" placeholder="0" name="stock" value={formData.stock} onChange={handleInputChange} />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Low Stock Threshold</label>
                                    <input type="number" className="input" placeholder="5" />
                                </div>
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Product Image</label>
                                <input
                                    type="file"
                                    id="productImageUpload"
                                    accept="image/*"
                                    style={{ display: 'none' }}
                                    onChange={handleImageUpload}
                                />
                                <div
                                    onClick={() => document.getElementById('productImageUpload').click()}
                                    style={{
                                        border: '2px dashed var(--color-border)',
                                        borderRadius: 'var(--radius-md)',
                                        padding: formData.image_url ? '0' : '2rem',
                                        textAlign: 'center',
                                        backgroundColor: 'var(--color-bg)',
                                        color: 'var(--color-text-muted)',
                                        cursor: 'pointer',
                                        overflow: 'hidden',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        minHeight: '150px'
                                    }}>
                                    {formData.image_url ? (
                                        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                                            <img src={formData.image_url} alt="Product Preview" style={{ width: '100%', height: '150px', objectFit: 'contain', backgroundColor: '#fff' }} />
                                            <button
                                                onClick={(e) => { e.stopPropagation(); setFormData(prev => ({ ...prev, image_url: '' })); }}
                                                style={{ position: 'absolute', top: '0.5rem', right: '0.5rem', background: 'rgba(255,255,255,0.8)', border: 'none', borderRadius: '50%', padding: '0.25rem', cursor: 'pointer', color: 'var(--color-danger)' }}
                                            >
                                                <X size={16} />
                                            </button>
                                        </div>
                                    ) : (
                                        <>
                                            <Upload size={24} style={{ margin: '0 auto 0.5rem auto' }} />
                                            <p style={{ fontSize: '0.875rem', margin: 0 }}>Click to upload image</p>
                                            <p style={{ fontSize: '0.75rem', margin: '0.25rem 0 0 0' }}>SVG, PNG, JPG (Max 2MB)</p>
                                        </>
                                    )}
                                </div>
                            </div>

                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--color-border)' }}>
                        <button className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                        <button className="btn btn-primary" onClick={handleSaveProduct} disabled={saving}>
                            {saving ? 'Saving...' : formData.id ? 'Update Product' : 'Save Product'}
                        </button>
                    </div>

                </div>
            )}

            {/* View Product Modal */}
            {viewProduct && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
                    <div className="card" style={{ width: '100%', maxWidth: '600px', backgroundColor: 'var(--color-surface)', position: 'relative' }}>
                        <button
                            style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer' }}
                            onClick={() => setViewProduct(null)}
                        >
                            <X size={20} />
                        </button>
                        <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Eye size={20} color="var(--color-primary)" />
                            Product Details
                        </h2>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>
                            {/* Left Side: Image Placeholder */}
                            <div style={{
                                backgroundColor: 'var(--color-bg)',
                                borderRadius: 'var(--radius-md)',
                                height: '150px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'var(--color-text-muted)',
                                border: '1px solid var(--color-border)'
                            }}>
                                No Image
                            </div>

                            {/* Right Side: Details */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                <div>
                                    <h3 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '0.25rem' }}>{viewProduct.name}</h3>
                                    <span style={{
                                        color: getStatusColor(viewProduct.status),
                                        backgroundColor: `${getStatusColor(viewProduct.status).replace('rgb', 'rgba').replace('var(--color-', '').replace(')', '')}1A`,
                                        padding: '0.25rem 0.5rem',
                                        borderRadius: 'var(--radius-full)',
                                        fontSize: '0.75rem',
                                        fontWeight: '600',
                                        border: `1px solid ${getStatusColor(viewProduct.status)}`
                                    }}>
                                        {viewProduct.status}
                                    </span>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '0.5rem' }}>
                                    <div>
                                        <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>SKU</p>
                                        <p style={{ fontWeight: '500', fontSize: '0.875rem' }}>{viewProduct.sku || 'N/A'}</p>
                                    </div>
                                    <div>
                                        <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>Category</p>
                                        <p style={{ fontWeight: '500', fontSize: '0.875rem' }}>{viewProduct.category || 'N/A'}</p>
                                    </div>
                                    <div>
                                        <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>Purchase Price</p>
                                        <p style={{ fontWeight: '500', fontSize: '0.875rem' }}>Rs {(viewProduct.purchase_price || viewProduct.cost || 0).toLocaleString()}</p>
                                    </div>
                                    <div>
                                        <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>Sale Price</p>
                                        <p style={{ fontWeight: '600', fontSize: '0.875rem', color: 'var(--color-primary)' }}>Rs {(viewProduct.sale_price || viewProduct.price || 0).toLocaleString()}</p>
                                    </div>
                                    <div>
                                        <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>Current Stock</p>
                                        <p style={{ fontWeight: '500', fontSize: '0.875rem' }}>{viewProduct.stock}</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--color-border)' }}>
                            <button className="btn btn-secondary" onClick={() => setViewProduct(null)}>Close</button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

export default Inventory;
