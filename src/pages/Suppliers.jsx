import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Search, Plus, Edit, Trash2, Phone, Mail, MapPin, Package, X, Building2, User } from 'lucide-react';
import { supplierService } from '../services/supplierService';
import { useAuth } from '../AuthContext';

/* ── Helpers ── */
const ACCENT_COLORS = ['#bdf44a', '#60a5fa', '#f472b6', '#fb923c', '#a78bfa', '#34d399'];
const getAccent = (name) => ACCENT_COLORS[(name?.charCodeAt(0) || 0) % ACCENT_COLORS.length];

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

const EMPTY = { name: '', contact_person: '', email: '', phone: '', address: '', category: '' };

const Suppliers = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [suppliers, setSuppliers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState(EMPTY);
    const [saving, setSaving] = useState(false);
    const { businessId } = useAuth();
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        if (businessId) fetchSuppliers();
    }, [businessId]);

    useEffect(() => {
        const p = new URLSearchParams(location.search);
        if (p.get('action') === 'add') {
            setFormData(EMPTY); setShowForm(true);
            navigate(location.pathname, { replace: true });
        }
    }, [location.search]);

    const fetchSuppliers = async () => {
        try { setSuppliers(await supplierService.getSuppliers(businessId)); }
        catch (e) { console.error('Failed to fetch suppliers', e); }
        finally { setLoading(false); }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSave = async () => {
        if (!formData.name) return alert('Supplier name is required');
        setSaving(true);
        try {
            if (formData.id) {
                const updated = await supplierService.updateSupplier(formData.id, formData);
                setSuppliers(suppliers.map(s => s.id === formData.id ? updated : s));
            } else {
                const newSup = await supplierService.addSupplier(formData, businessId);
                setSuppliers([newSup, ...suppliers]);
            }
            setShowForm(false); setFormData(EMPTY);
        } catch (e) {
            console.error('Failed to save supplier', e);
            alert(`Failed to save supplier: ${e?.message || JSON.stringify(e)}`);
        }
        finally { setSaving(false); }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this supplier?')) return;
        try { await supplierService.deleteSupplier(id); setSuppliers(suppliers.filter(s => s.id !== id)); }
        catch (e) { console.error('Failed to delete supplier', e); }
    };

    const filteredSuppliers = suppliers.filter(s =>
        s.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.contact_person?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.category?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '3rem' }}>

            {/* ── Premium Header ── */}
            <div style={{
                background: 'linear-gradient(135deg, rgba(96,165,250,0.08), rgba(139,92,246,0.04))',
                border: '1px solid rgba(96,165,250,0.12)', borderRadius: '20px',
                padding: '1rem 1.25rem',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'linear-gradient(135deg, #60a5fa, #818cf8)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 16px rgba(96,165,250,0.3)' }}>
                        <Building2 size={18} color="#fff" strokeWidth={2.5} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '1.1rem', fontWeight: '900', margin: 0, color: '#fff', letterSpacing: '-0.02em' }}>Suppliers</h1>
                        <p style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', margin: 0, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{suppliers.length} Suppliers · Partner Management</p>
                    </div>
                </div>
                <button onClick={() => { setFormData(EMPTY); setShowForm(true); }} style={{ padding: '0.55rem 1rem', borderRadius: '12px', border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg, #60a5fa, #818cf8)', color: '#fff', fontWeight: '800', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.4rem', boxShadow: '0 4px 14px rgba(96,165,250,0.3)' }}>
                    <Plus size={15} /> Add Supplier
                </button>
            </div>

            {/* ── KPI mini strip ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '0.55rem' }}>
                {[
                    { label: 'Total', val: suppliers.length, color: '#60a5fa', bg: 'rgba(96,165,250,0.08)', border: 'rgba(96,165,250,0.15)' },
                    { label: 'With Phone', val: suppliers.filter(s => s.phone).length, color: '#4ade80', bg: 'rgba(74,222,128,0.08)', border: 'rgba(74,222,128,0.15)' },
                    { label: 'With Email', val: suppliers.filter(s => s.email).length, color: '#f472b6', bg: 'rgba(244,114,182,0.08)', border: 'rgba(244,114,182,0.15)' },
                ].map(k => (
                    <div key={k.label} style={{ background: k.bg, border: `1px solid ${k.border}`, borderRadius: '14px', padding: '0.65rem 0.875rem' }}>
                        <div style={{ fontSize: '0.52rem', fontWeight: '800', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.2rem' }}>{k.label}</div>
                        <div style={{ fontSize: '1.2rem', fontWeight: '900', color: k.color, letterSpacing: '-0.03em' }}>{k.val}</div>
                    </div>
                ))}
            </div>

            {/* ── Search ── */}
            <div style={{ position: 'relative' }}>
                <Search size={15} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.3)' }} />
                <input
                    type="text"
                    placeholder="Search suppliers, contact, category..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    style={{ width: '100%', boxSizing: 'border-box', padding: '0.75rem 1rem 0.75rem 2.6rem', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '13px', color: '#fff', fontSize: '0.82rem', outline: 'none', fontFamily: 'inherit' }}
                />
            </div>

            {/* ── Supplier Cards Grid ── */}
            {loading ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: 'rgba(255,255,255,0.3)', fontSize: '0.82rem' }}>Loading suppliers...</div>
            ) : filteredSuppliers.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.875rem' }}>
                    <div style={{ width: '54px', height: '54px', borderRadius: '15px', background: 'rgba(96,165,250,0.06)', border: '1px dashed rgba(96,165,250,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Building2 size={22} color="rgba(96,165,250,0.3)" />
                    </div>
                    <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.82rem', fontWeight: '600', margin: 0 }}>No suppliers found.</p>
                    <button onClick={() => { setFormData(EMPTY); setShowForm(true); }} style={{ padding: '0.5rem 1.25rem', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #60a5fa, #818cf8)', color: '#fff', fontWeight: '700', fontSize: '0.75rem', cursor: 'pointer' }}>+ Add First Supplier</button>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '0.8rem' }}>
                    {filteredSuppliers.map(s => {
                        const accent = getAccent(s.name);
                        const initials = s.name?.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
                        return (
                            <div key={s.id} style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(96,165,250,0.08)', borderRadius: '18px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                                {/* Top accent stripe */}
                                <div style={{ height: '3px', background: `linear-gradient(90deg, ${accent}, transparent)` }} />

                                <div style={{ padding: '0.875rem', flex: 1, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                    {/* Row 1: avatar + name + actions */}
                                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flex: 1, minWidth: 0 }}>
                                            {/* Avatar */}
                                            <div style={{ width: '40px', height: '40px', borderRadius: '11px', background: `${accent}18`, border: `1px solid ${accent}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: '900', color: accent, flexShrink: 0, letterSpacing: '-0.03em' }}>
                                                {initials || <Building2 size={16} />}
                                            </div>
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{ fontWeight: '800', fontSize: '0.9rem', color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</div>
                                                {s.category && (
                                                    <span style={{ display: 'inline-block', padding: '0.1rem 0.4rem', background: `${accent}12`, border: `1px solid ${accent}25`, borderRadius: '6px', fontSize: '0.6rem', fontWeight: '800', color: accent, marginTop: '2px' }}>{s.category}</span>
                                                )}
                                            </div>
                                        </div>
                                        {/* Edit/Delete */}
                                        <div style={{ display: 'flex', gap: '0.3rem', flexShrink: 0 }}>
                                            <button onClick={() => { setFormData(s); setShowForm(true); }} style={{ background: 'rgba(96,165,250,0.08)', border: '1px solid rgba(96,165,250,0.18)', borderRadius: '8px', color: '#60a5fa', cursor: 'pointer', padding: '0.3rem', display: 'flex' }}><Edit size={13} /></button>
                                            <button onClick={() => handleDelete(s.id)} style={{ background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.18)', borderRadius: '8px', color: '#f87171', cursor: 'pointer', padding: '0.3rem', display: 'flex' }}><Trash2 size={13} /></button>
                                        </div>
                                    </div>

                                    {/* Row 2: contact info pills */}
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                                        {s.contact_person && (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.72rem', color: 'rgba(255,255,255,0.45)', fontWeight: '600' }}>
                                                <User size={11} color="rgba(255,255,255,0.25)" /> {s.contact_person}
                                            </div>
                                        )}
                                        {s.phone && (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.72rem', color: 'rgba(255,255,255,0.45)', fontWeight: '600' }}>
                                                <Phone size={11} color="#4ade80" /> {s.phone}
                                            </div>
                                        )}
                                        {s.email && (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.72rem', color: 'rgba(255,255,255,0.45)', fontWeight: '600', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                <Mail size={11} color="#f472b6" /> {s.email}
                                            </div>
                                        )}
                                        {s.address && (
                                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.45rem', fontSize: '0.68rem', color: 'rgba(255,255,255,0.3)', fontWeight: '600' }}>
                                                <MapPin size={11} color="rgba(255,255,255,0.2)" style={{ flexShrink: 0, marginTop: '1px' }} />
                                                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.address}</span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Row 3: Call / Email action buttons */}
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem', borderTop: '1px solid rgba(255,255,255,0.04)', paddingTop: '0.6rem', marginTop: 'auto' }}>
                                        <a href={`tel:${s.phone}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', padding: '0.5rem', borderRadius: '10px', border: '1px solid rgba(74,222,128,0.2)', background: 'rgba(74,222,128,0.06)', color: '#4ade80', fontSize: '0.72rem', fontWeight: '700', textDecoration: 'none' }}>
                                            <Phone size={12} /> Call
                                        </a>
                                        <a href={`mailto:${s.email}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', padding: '0.5rem', borderRadius: '10px', border: '1px solid rgba(244,114,182,0.2)', background: 'rgba(244,114,182,0.06)', color: '#f472b6', fontSize: '0.72rem', fontWeight: '700', textDecoration: 'none' }}>
                                            <Mail size={12} /> Email
                                        </a>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* ── Bottom Sheet Modal ── */}
            {showForm && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(12px)', zIndex: 10000, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} onClick={e => e.target === e.currentTarget && setShowForm(false)}>
                    <div style={{ width: '100%', maxWidth: '520px', background: 'linear-gradient(145deg, #101820, #0c1218)', border: '1px solid rgba(96,165,250,0.12)', borderRadius: '24px 24px 0 0', overflow: 'hidden', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>

                        {/* Modal header */}
                        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'linear-gradient(90deg, rgba(96,165,250,0.07), transparent)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                <div style={{ width: '30px', height: '30px', borderRadius: '9px', background: 'linear-gradient(135deg, #60a5fa, #818cf8)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Building2 size={15} color="#fff" />
                                </div>
                                <h2 style={{ margin: 0, fontSize: '0.95rem', fontWeight: '900', color: '#fff' }}>{formData.id ? 'Edit Supplier' : 'Add New Supplier'}</h2>
                            </div>
                            <button onClick={() => setShowForm(false)} style={{ background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: '8px', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', padding: '0.35rem', display: 'flex' }}><X size={18} /></button>
                        </div>

                        {/* Modal body */}
                        <div style={{ padding: '1.25rem', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                            <div><FL required>Supplier Name</FL><input name="name" style={inputSt} placeholder="e.g. ABC Wholesalers" value={formData.name} onChange={handleInputChange} /></div>
                            <div><FL>Category</FL><input name="category" style={inputSt} placeholder="e.g. Electronics, Textiles" value={formData.category} onChange={handleInputChange} /></div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                <div><FL>Contact Person</FL><input name="contact_person" style={inputSt} placeholder="John Doe" value={formData.contact_person} onChange={handleInputChange} /></div>
                                <div><FL>Phone</FL><input name="phone" style={inputSt} placeholder="+92 300 ..." value={formData.phone} onChange={handleInputChange} /></div>
                            </div>
                            <div><FL>Email</FL><input type="email" name="email" style={inputSt} placeholder="supplier@company.com" value={formData.email} onChange={handleInputChange} /></div>
                            <div><FL>Address</FL><textarea name="address" style={{ ...inputSt, minHeight: '72px', resize: 'vertical' }} placeholder="Full address..." value={formData.address} onChange={handleInputChange} /></div>
                        </div>

                        {/* Modal footer */}
                        <div style={{ padding: '1rem 1.25rem', borderTop: '1px solid rgba(255,255,255,0.05)', background: 'rgba(255,255,255,0.01)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', flexShrink: 0 }}>
                            <button onClick={() => setShowForm(false)} style={{ padding: '0.75rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.6)', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer' }}>Cancel</button>
                            <button onClick={handleSave} disabled={saving} style={{ padding: '0.75rem', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #60a5fa, #818cf8)', color: '#fff', fontWeight: '800', fontSize: '0.82rem', cursor: saving ? 'not-allowed' : 'pointer', boxShadow: '0 4px 14px rgba(96,165,250,0.3)', opacity: saving ? 0.7 : 1 }}>
                                {saving ? 'Saving...' : formData.id ? '✓ Update' : '+ Save Supplier'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Suppliers;
