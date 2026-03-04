import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Search, Plus, Edit, Trash2, Phone, Mail, MapPin, Gift, CreditCard, MessageSquare, Users, Star, X, User } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { customerService } from '../services/customerService';
import { loyaltyService } from '../services/loyaltyService';

/* ─── Accent colors per initial letter bucket ─── */
const AVATAR_COLORS = [
    { bg: 'rgba(163,230,53,0.15)', border: 'rgba(163,230,53,0.3)', text: '#bdf44a' },
    { bg: 'rgba(96,165,250,0.15)', border: 'rgba(96,165,250,0.3)', text: '#60a5fa' },
    { bg: 'rgba(251,191,36,0.15)', border: 'rgba(251,191,36,0.3)', text: '#fbbf24' },
    { bg: 'rgba(244,114,182,0.15)', border: 'rgba(244,114,182,0.3)', text: '#f472b6' },
    { bg: 'rgba(167,139,250,0.15)', border: 'rgba(167,139,250,0.3)', text: '#a78bfa' },
    { bg: 'rgba(52,211,153,0.15)', border: 'rgba(52,211,153,0.3)', text: '#34d399' },
];
const avatarColor = (name) => AVATAR_COLORS[(name?.charCodeAt(0) || 0) % AVATAR_COLORS.length];

const fieldStyle = {
    width: '100%', padding: '0.65rem 0.875rem',
    background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: '12px', color: '#fff', fontSize: '0.85rem',
    outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box',
};

const FieldLabel = ({ children, required }) => (
    <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: '800', color: 'rgba(255,255,255,0.38)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '0.4rem' }}>
        {children}{required && <span style={{ color: '#f87171', marginLeft: '2px' }}>*</span>}
    </label>
);

const Customers = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { businessId, hasPermission } = useAuth();
    const canManageCustomers = hasPermission('manage_sales');

    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [showCustomerModal, setShowCustomerModal] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [currentCustomer, setCurrentCustomer] = useState(null);
    const [formData, setFormData] = useState({ name: '', phone: '', email: '', address: '' });
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (businessId) fetchCustomers();
    }, [businessId]);

    useEffect(() => {
        const queryParams = new URLSearchParams(location.search);
        if (queryParams.get('action') === 'add') {
            openAddModal();
            navigate(location.pathname, { replace: true });
        }
    }, [location.search]);

    const fetchCustomers = async () => {
        setLoading(true);
        try {
            const data = await customerService.getCustomers(businessId);
            setCustomers(data || []);
        } catch (error) {
            console.error('Failed to fetch customers', error);
        } finally {
            setLoading(false);
        }
    };

    const filteredCustomers = customers.filter(c => {
        const q = searchQuery.toLowerCase();
        return (c.name?.toLowerCase().includes(q)) || (c.phone?.toLowerCase().includes(q)) || (c.email?.toLowerCase().includes(q));
    });

    const openAddModal = () => {
        setIsEditing(false); setCurrentCustomer(null);
        setFormData({ name: '', phone: '', email: '', address: '' });
        setShowCustomerModal(true);
    };

    const openEditModal = (customer) => {
        setIsEditing(true); setCurrentCustomer(customer);
        setFormData({ name: customer.name || '', phone: customer.phone || '', email: customer.email || '', address: customer.address || '' });
        setShowCustomerModal(true);
    };

    const handleCloseModal = () => {
        setShowCustomerModal(false);
        setFormData({ name: '', phone: '', email: '', address: '' });
    };

    const handleSaveCustomer = async (e) => {
        e.preventDefault();
        if (!formData.name.trim()) { alert('Customer Name is required.'); return; }
        setIsSaving(true);
        try {
            if (isEditing && currentCustomer) {
                await customerService.updateCustomer(currentCustomer.id, formData);
            } else {
                await customerService.addCustomer({ ...formData, business_id: businessId });
            }
            await fetchCustomers();
            handleCloseModal();
        } catch (error) {
            console.error('Failed to save customer', error);
            alert('Failed to save customer. Please try again.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleDeleteCustomer = async (id) => {
        if (!window.confirm('Delete this customer? This cannot be undone.')) return;
        try {
            await customerService.deleteCustomer(id);
            setCustomers(customers.filter(c => c.id !== id));
        } catch (error) {
            console.error('Failed to delete customer', error);
            alert('Failed to delete customer. Ensure no linked sales exist.');
        }
    };

    if (!canManageCustomers) return (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#f87171' }}>
            <h2>Access Denied</h2>
            <p style={{ color: 'rgba(255,255,255,0.4)' }}>You do not have permission to manage customers.</p>
        </div>
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '3rem' }}>

            {/* ── Premium Header ── */}
            <div style={{
                background: 'linear-gradient(135deg, rgba(96,165,250,0.07), rgba(167,139,250,0.03))',
                border: '1px solid rgba(96,165,250,0.12)', borderRadius: '20px',
                padding: '1rem 1.25rem',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'linear-gradient(135deg, #60a5fa, #a78bfa)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 16px rgba(96,165,250,0.3)' }}>
                        <Users size={18} color="#000" strokeWidth={2.5} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '1.1rem', fontWeight: '900', margin: 0, color: '#fff', letterSpacing: '-0.02em' }}>Customer Management</h1>
                        <p style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', margin: 0, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{customers.length} Customers · Loyalty &amp; Credits</p>
                    </div>
                </div>
                <button onClick={openAddModal} style={{
                    padding: '0.55rem 1rem', borderRadius: '12px', border: 'none', cursor: 'pointer',
                    background: 'linear-gradient(135deg, #60a5fa, #a78bfa)', color: '#000',
                    fontWeight: '800', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.4rem',
                    boxShadow: '0 4px 14px rgba(96,165,250,0.3)'
                }}>
                    <Plus size={15} /> Add Customer
                </button>
            </div>

            {/* ── Search Bar ── */}
            <div style={{ position: 'relative' }}>
                <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.3)' }} />
                <input
                    type="text"
                    placeholder="Search by Name, Phone, or Email..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    style={{
                        width: '100%', boxSizing: 'border-box',
                        padding: '0.75rem 1rem 0.75rem 2.75rem',
                        background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)',
                        borderRadius: '14px', color: '#fff', fontSize: '0.85rem', outline: 'none',
                        fontFamily: 'inherit'
                    }}
                />
            </div>

            {/* ── Desktop Table ── */}
            <div className="card desktop-only" style={{ padding: 0, overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                            {['Name', 'Contact', 'Points', 'Credit', 'Actions'].map(h => (
                                <th key={h} style={{ padding: '0.875rem 1rem', fontWeight: '800', fontSize: '0.72rem', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan="5" style={{ padding: '2rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>Loading customers...</td></tr>
                        ) : filteredCustomers.length === 0 ? (
                            <tr><td colSpan="5" style={{ padding: '2rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>{searchQuery ? 'No results for your search.' : 'No customers yet. Click "Add Customer".'}</td></tr>
                        ) : filteredCustomers.map(c => {
                            const ac = avatarColor(c.name);
                            return (
                                <tr key={c.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                                    <td style={{ padding: '0.875rem 1rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                            <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: ac.bg, border: `1px solid ${ac.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '0.85rem', color: ac.text, flexShrink: 0 }}>{c.name?.charAt(0).toUpperCase()}</div>
                                            <div>
                                                <div style={{ fontWeight: '700', fontSize: '0.85rem', color: '#fff' }}>{c.name}</div>
                                                {c.address && <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.3)', display: 'flex', alignItems: 'center', gap: '0.2rem' }}><MapPin size={10} />{c.address}</div>}
                                            </div>
                                        </div>
                                    </td>
                                    <td style={{ padding: '0.875rem 1rem' }}>
                                        {c.phone && <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.6)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}><Phone size={12} />{c.phone}</div>}
                                        {c.email && <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.4)', display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '2px' }}><Mail size={12} />{c.email}</div>}
                                    </td>
                                    <td style={{ padding: '0.875rem 1rem' }}>
                                        <span style={{ padding: '0.2rem 0.5rem', background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.2)', borderRadius: '8px', fontSize: '0.72rem', fontWeight: '700', color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '0.3rem', width: 'fit-content' }}>
                                            <Star size={11} />{Math.floor(c.loyalty_points || 0)}
                                        </span>
                                    </td>
                                    <td style={{ padding: '0.875rem 1rem' }}>
                                        <span style={{ fontSize: '0.82rem', fontWeight: '700', color: (c.store_credit || 0) > 0 ? '#4ade80' : 'rgba(255,255,255,0.4)' }}>Rs {(c.store_credit || 0).toLocaleString()}</span>
                                    </td>
                                    <td style={{ padding: '0.875rem 1rem' }}>
                                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                                            <button onClick={() => openEditModal(c)} style={{ background: 'rgba(96,165,250,0.1)', border: '1px solid rgba(96,165,250,0.2)', borderRadius: '8px', color: '#60a5fa', cursor: 'pointer', padding: '0.35rem', display: 'flex' }}><Edit size={15} /></button>
                                            <button onClick={() => handleDeleteCustomer(c.id)} style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.2)', borderRadius: '8px', color: '#f87171', cursor: 'pointer', padding: '0.35rem', display: 'flex' }}><Trash2 size={15} /></button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* ── Mobile Cards ── */}
            <div className="mobile-only">
                {loading ? (
                    <div style={{ textAlign: 'center', padding: '3rem', color: 'rgba(255,255,255,0.3)', fontSize: '0.82rem' }}>Loading customers...</div>
                ) : filteredCustomers.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
                        <div style={{ width: '52px', height: '52px', borderRadius: '14px', background: 'rgba(96,165,250,0.06)', border: '1px dashed rgba(96,165,250,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Users size={22} color="rgba(96,165,250,0.4)" />
                        </div>
                        <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.8rem', fontWeight: '600', margin: 0 }}>{searchQuery ? 'No customers found.' : 'No customers yet.'}</p>
                        {!searchQuery && <p style={{ color: 'rgba(255,255,255,0.18)', fontSize: '0.68rem', margin: 0 }}>Tap "Add Customer" to get started</p>}
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {filteredCustomers.map(c => {
                            const ac = avatarColor(c.name);
                            const pts = Math.floor(c.loyalty_points || 0);
                            const crd = c.store_credit || 0;
                            return (
                                <div key={c.id} style={{
                                    background: 'rgba(255,255,255,0.025)',
                                    border: '1px solid rgba(96,165,250,0.1)',
                                    borderRadius: '18px', overflow: 'hidden', position: 'relative'
                                }}>
                                    {/* Top accent bar */}
                                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px', background: `linear-gradient(90deg, ${ac.text}, transparent)` }} />

                                    {/* Card header */}
                                    <div style={{ padding: '0.875rem 1rem 0.5rem', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: 0 }}>
                                            {/* Avatar */}
                                            <div style={{ width: '42px', height: '42px', borderRadius: '13px', background: ac.bg, border: `1.5px solid ${ac.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '900', fontSize: '1rem', color: ac.text, flexShrink: 0, boxShadow: `0 0 12px ${ac.text}20` }}>
                                                {c.name?.charAt(0).toUpperCase()}
                                            </div>
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{ fontWeight: '800', fontSize: '0.92rem', color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</div>
                                                {c.phone && <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.4)', fontWeight: '600', marginTop: '1px' }}>{c.phone}</div>}
                                                {c.email && <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.25)', fontWeight: '600' }}>{c.email}</div>}
                                            </div>
                                        </div>
                                        {/* Edit / Delete */}
                                        <div style={{ display: 'flex', gap: '0.4rem', flexShrink: 0 }}>
                                            <button onClick={() => openEditModal(c)} style={{ background: 'rgba(96,165,250,0.1)', border: '1px solid rgba(96,165,250,0.2)', borderRadius: '9px', color: '#60a5fa', cursor: 'pointer', padding: '0.35rem', display: 'flex' }}><Edit size={15} /></button>
                                            <button onClick={() => handleDeleteCustomer(c.id)} style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.2)', borderRadius: '9px', color: '#f87171', cursor: 'pointer', padding: '0.35rem', display: 'flex' }}><Trash2 size={15} /></button>
                                        </div>
                                    </div>

                                    {/* Stat pills */}
                                    <div style={{ padding: '0 1rem 0.75rem', display: 'flex', gap: '0.5rem' }}>
                                        <div style={{ flex: 1, background: 'rgba(251,191,36,0.07)', border: '1px solid rgba(251,191,36,0.15)', borderRadius: '10px', padding: '0.4rem 0.6rem' }}>
                                            <div style={{ fontSize: '0.55rem', fontWeight: '800', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>Points</div>
                                            <div style={{ fontSize: '0.9rem', fontWeight: '900', color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Star size={12} />{pts}</div>
                                        </div>
                                        <div style={{ flex: 1, background: crd > 0 ? 'rgba(74,222,128,0.07)' : 'rgba(255,255,255,0.025)', border: `1px solid ${crd > 0 ? 'rgba(74,222,128,0.15)' : 'rgba(255,255,255,0.06)'}`, borderRadius: '10px', padding: '0.4rem 0.6rem' }}>
                                            <div style={{ fontSize: '0.55rem', fontWeight: '800', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>Credit</div>
                                            <div style={{ fontSize: '0.9rem', fontWeight: '900', color: crd > 0 ? '#4ade80' : 'rgba(255,255,255,0.35)' }}>Rs {crd.toLocaleString()}</div>
                                        </div>
                                    </div>

                                    {/* Action buttons */}
                                    <div style={{ borderTop: '1px solid rgba(255,255,255,0.04)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1px', background: 'rgba(255,255,255,0.04)' }}>
                                        <a href={`tel:${c.phone}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', padding: '0.65rem', textDecoration: 'none', background: 'rgba(96,165,250,0.06)', color: '#60a5fa', fontWeight: '700', fontSize: '0.75rem', borderRight: '1px solid rgba(255,255,255,0.04)' }}>
                                            <Phone size={14} /> Call
                                        </a>
                                        <a href={`https://wa.me/${c.phone?.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', padding: '0.65rem', textDecoration: 'none', background: 'rgba(37,211,102,0.06)', color: '#25D366', fontWeight: '700', fontSize: '0.75rem' }}>
                                            <MessageSquare size={14} /> WhatsApp
                                        </a>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* ── Premium Modal ── */}
            {showCustomerModal && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(12px)', zIndex: 10000, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
                    <div style={{
                        width: '100%', maxWidth: '520px',
                        background: 'linear-gradient(145deg, #141c14, #0d1510)',
                        border: '1px solid rgba(96,165,250,0.15)',
                        borderRadius: '24px 24px 0 0',
                        overflow: 'hidden', margin: '0'
                    }}>
                        {/* Modal header */}
                        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'linear-gradient(90deg, rgba(96,165,250,0.06), transparent)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                <div style={{ width: '30px', height: '30px', borderRadius: '9px', background: 'linear-gradient(135deg, #60a5fa, #a78bfa)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <User size={15} color="#000" />
                                </div>
                                <h2 style={{ margin: 0, fontSize: '0.95rem', fontWeight: '900', color: '#fff' }}>{isEditing ? 'Edit Customer' : 'New Customer'}</h2>
                            </div>
                            <button onClick={handleCloseModal} style={{ background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: '8px', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', padding: '0.35rem', display: 'flex' }}><X size={18} /></button>
                        </div>

                        <form onSubmit={handleSaveCustomer} style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                            <div>
                                <FieldLabel required>Customer Name</FieldLabel>
                                <input type="text" required style={fieldStyle} value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="e.g. Ali Raza" />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                <div>
                                    <FieldLabel>Phone Number</FieldLabel>
                                    <input type="tel" style={fieldStyle} value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} placeholder="+92 300 1234567" />
                                </div>
                                <div>
                                    <FieldLabel>Email</FieldLabel>
                                    <input type="email" style={fieldStyle} value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} placeholder="ali@example.com" />
                                </div>
                            </div>

                            <div>
                                <FieldLabel>Shipping Address</FieldLabel>
                                <textarea rows="2" style={{ ...fieldStyle, resize: 'vertical', minHeight: '60px' }} value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })} placeholder="Enter full address..." />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.25rem' }}>
                                <button type="button" onClick={handleCloseModal} style={{ padding: '0.75rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.6)', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer' }}>
                                    Cancel
                                </button>
                                <button type="submit" disabled={isSaving} style={{ padding: '0.75rem', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #60a5fa, #a78bfa)', color: '#000', fontWeight: '800', fontSize: '0.82rem', cursor: isSaving ? 'not-allowed' : 'pointer', boxShadow: '0 4px 14px rgba(96,165,250,0.3)' }}>
                                    {isSaving ? 'Saving...' : isEditing ? '✓ Update Customer' : '+ Add Customer'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Customers;
