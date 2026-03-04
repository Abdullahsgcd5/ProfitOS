import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Shield, X, Users, Crown, User, Mail, DollarSign, Briefcase } from 'lucide-react';
import { userService } from '../services/userService';
import { useAuth } from '../AuthContext';

/* ── helpers ── */
const ACCENT = { owner: { color: '#a78bfa', bg: 'rgba(167,139,250,0.1)', border: 'rgba(167,139,250,0.2)', label: 'Owner' }, admin: { color: '#60a5fa', bg: 'rgba(96,165,250,0.1)', border: 'rgba(96,165,250,0.2)', label: 'Admin' }, staff: { color: '#4ade80', bg: 'rgba(74,222,128,0.1)', border: 'rgba(74,222,128,0.2)', label: 'Staff' } };
const getAccent = r => ACCENT[r] || ACCENT.staff;
const AVATAR_COLORS = ['#bdf44a', '#60a5fa', '#f472b6', '#fb923c', '#a78bfa', '#34d399', '#fbbf24'];
const getAvatarColor = (name) => AVATAR_COLORS[(name?.charCodeAt(0) || 0) % AVATAR_COLORS.length];

const StatusDot = ({ status }) => {
    const c = status === 'Active' ? '#4ade80' : status === 'Invited' ? '#60a5fa' : '#94a3b8';
    return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.65rem', fontWeight: '800', color: c, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: c, boxShadow: `0 0 4px ${c}` }} />{status}
        </span>
    );
};

const RoleBadge = ({ role }) => {
    const a = getAccent(role);
    return <span style={{ padding: '0.15rem 0.5rem', borderRadius: '8px', fontSize: '0.6rem', fontWeight: '800', background: a.bg, border: `1px solid ${a.border}`, color: a.color, textTransform: 'uppercase', letterSpacing: '0.4px' }}>{a.label}</span>;
};

const FL = ({ children, required }) => (
    <label style={{ display: 'block', fontSize: '0.62rem', fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '0.4rem' }}>
        {children}{required && <span style={{ color: '#f87171', marginLeft: '2px' }}>*</span>}
    </label>
);
const inputSt = { width: '100%', padding: '0.65rem 0.875rem', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', color: '#fff', fontSize: '0.82rem', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' };

const PERMS = [
    { key: 'view_dashboard', label: 'Dashboard Overview' },
    { key: 'manage_inventory', label: 'Inventory' },
    { key: 'manage_sales', label: 'Sales' },
    { key: 'view_profit_reports', label: 'Profit & Reports' },
    { key: 'manage_expenses', label: 'Expenses' },
    { key: 'manage_loans', label: 'Loans' },
    { key: 'manage_customers', label: 'Customers' },
    { key: 'manage_suppliers', label: 'Suppliers' },
    { key: 'manage_purchase_orders', label: 'Purchase Orders' },
    { key: 'manage_payroll', label: 'Payroll' },
    { key: 'manage_attendance', label: 'Attendance' },
    { key: 'view_pdf_reports', label: 'PDF Reports' },
    { key: 'manage_settings', label: 'Settings' },
    { key: 'manage_users', label: 'Manage Users' },
    { key: 'view_audit_logs', label: 'Audit Logs' },
    { key: 'use_data_wizard', label: 'Data Wizard' },
];

const DEFAULT_PERMS = { view_dashboard: true, manage_inventory: true, manage_sales: true, view_profit_reports: false, manage_expenses: false, manage_loans: false, manage_settings: false, manage_users: false, view_pdf_reports: true, manage_customers: false, manage_suppliers: false, manage_purchase_orders: false, manage_payroll: false, manage_attendance: false, view_audit_logs: false, use_data_wizard: false };

const EMPTY = { name: '', email: '', role: 'staff', status: 'Active', base_salary: 0, permissions: { ...DEFAULT_PERMS } };

const UserAdmin = () => {
    const [showModal, setShowModal] = useState(false);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [formData, setFormData] = useState(EMPTY);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);
    const { businessId } = useAuth();

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 1024);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const normalizeRole = (role) => {
        if (!role) return 'staff';
        const r = role.toLowerCase();
        if (r.includes('owner')) return 'owner';
        if (r.includes('admin')) return 'admin';
        return 'staff';
    };

    useEffect(() => { if (businessId) fetchUsers(); }, [businessId]);

    const fetchUsers = async () => {
        try { setUsers(await userService.getUsers(businessId)); }
        catch (e) { console.error('Failed to fetch users', e); }
        finally { setLoading(false); }
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        if (type === 'checkbox') {
            setFormData(prev => ({ ...prev, permissions: { ...prev.permissions, [name]: checked } }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleToggleAllPermissions = (checked) => {
        setFormData(prev => ({ ...prev, permissions: Object.fromEntries(PERMS.map(p => [p.key, checked])) }));
    };

    const openAdd = () => { setFormData(EMPTY); setErrorMsg(''); setShowModal(true); };
    const openEdit = (user) => {
        setFormData({ ...user, name: user.full_name || '', role: normalizeRole(user.role), base_salary: user.base_salary || 0, permissions: user.permissions || { ...DEFAULT_PERMS } });
        setErrorMsg(''); setShowModal(true);
    };

    const handleDeleteUser = async (id) => {
        if (!window.confirm('Delete this user?')) return;
        try { await userService.deleteUser(id); setUsers(users.filter(u => u.id !== id)); }
        catch (e) { console.error('Failed to delete user', e); alert('Failed to delete user.'); }
    };

    const handleSaveUser = async () => {
        const nameVal = formData.name || formData.full_name || '';
        if (!nameVal || !formData.email || !formData.role) { setErrorMsg('Name, email, and role are required.'); return; }
        setErrorMsg(''); setSaving(true);
        try {
            const ud = { name: nameVal, email: formData.email, role: formData.role, base_salary: Number(formData.base_salary) || 0, status: formData.id ? formData.status : 'Invited' };
            if (formData.id) {
                const updated = await userService.updateUser(formData.id, { ...ud, permissions: formData.permissions });
                setUsers(users.map(u => u.id === formData.id ? updated : u));
            } else {
                const newUser = await userService.addUser({ ...ud, permissions: formData.permissions }, businessId);
                setUsers([newUser, ...users]);
            }
            setShowModal(false); setFormData(EMPTY);
        } catch (e) { console.error('Failed to save user:', e); setErrorMsg(e?.message || 'Failed to save user.'); }
        finally { setSaving(false); }
    };

    /* KPIs */
    const ownerCount = users.filter(u => normalizeRole(u.role) === 'owner').length;
    const adminCount = users.filter(u => normalizeRole(u.role) === 'admin').length;
    const activeCount = users.filter(u => u.status === 'Active' || u.status === 'active').length;

    const allGranted = Object.values(formData.permissions).every(v => v);
    const grantedCount = Object.values(formData.permissions).filter(Boolean).length;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '3rem' }}>

            {/* ── Premium Header ── */}
            <div style={{ background: 'linear-gradient(135deg, rgba(167,139,250,0.07), rgba(96,165,250,0.04))', border: '1px solid rgba(167,139,250,0.12)', borderRadius: '20px', padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'linear-gradient(135deg, #a78bfa, #818cf8)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 16px rgba(167,139,250,0.3)' }}>
                        <Shield size={18} color="#fff" strokeWidth={2.5} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '1.1rem', fontWeight: '900', margin: 0, color: '#fff', letterSpacing: '-0.02em' }}>User Administration</h1>
                        <p style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', margin: 0, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{users.length} Members · Access Control</p>
                    </div>
                </div>
                <button onClick={openAdd} style={{ padding: '0.55rem 1rem', borderRadius: '12px', border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg, #a78bfa, #818cf8)', color: '#fff', fontWeight: '800', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.4rem', boxShadow: '0 4px 14px rgba(167,139,250,0.3)' }}>
                    <Plus size={15} /> Add User
                </button>
            </div>

            {/* ── KPI strip ── */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4,1fr)', gap: '0.65rem' }}>
                {[
                    { label: 'Total', val: users.length, color: '#a78bfa', bg: 'rgba(167,139,250,0.08)', border: 'rgba(167,139,250,0.15)' },
                    { label: 'Active', val: activeCount, color: '#4ade80', bg: 'rgba(74,222,128,0.08)', border: 'rgba(74,222,128,0.15)' },
                    { label: 'Owners', val: ownerCount, color: '#fbbf24', bg: 'rgba(251,191,36,0.08)', border: 'rgba(251,191,36,0.15)' },
                    { label: 'Admins', val: adminCount, color: '#60a5fa', bg: 'rgba(96,165,250,0.08)', border: 'rgba(96,165,250,0.15)' },
                ].map(k => (
                    <div key={k.label} style={{ background: k.bg, border: `1px solid ${k.border}`, borderRadius: '16px', padding: '0.75rem 0.875rem' }}>
                        <div style={{ fontSize: '0.52rem', fontWeight: '800', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '0.35rem' }}>{k.label}</div>
                        <div style={{ fontSize: '1.4rem', fontWeight: '900', color: k.color, letterSpacing: '-0.03em' }}>{k.val}</div>
                    </div>
                ))}
            </div>

            {/* ── Desktop Table ── */}
            {!isMobile && (
                <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                            <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                {['Member', 'Email', 'Role', 'Status', 'Actions'].map(h => (
                                    <th key={h} style={{ padding: '0.75rem 1rem', fontSize: '0.65rem', fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan="5" style={{ padding: '2rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>Loading users...</td></tr>
                            ) : users.length === 0 ? (
                                <tr><td colSpan="5" style={{ padding: '2rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>No users found.</td></tr>
                            ) : users.map(u => {
                                const avatarC = getAvatarColor(u.full_name);
                                const initials = u.full_name?.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase() || '?';
                                return (
                                    <tr key={u.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                                        <td style={{ padding: '0.75rem 1rem' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                                <div style={{ width: '34px', height: '34px', borderRadius: '9px', background: `${avatarC}18`, border: `1px solid ${avatarC}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: '900', color: avatarC, flexShrink: 0 }}>{initials}</div>
                                                <span style={{ fontWeight: '700', fontSize: '0.82rem', color: '#fff' }}>{u.full_name || '—'}</span>
                                            </div>
                                        </td>
                                        <td style={{ padding: '0.75rem 1rem', fontSize: '0.72rem', color: 'rgba(255,255,255,0.4)', fontWeight: '600' }}>{u.email}</td>
                                        <td style={{ padding: '0.75rem 1rem' }}><RoleBadge role={normalizeRole(u.role)} /></td>
                                        <td style={{ padding: '0.75rem 1rem' }}><StatusDot status={u.status} /></td>
                                        <td style={{ padding: '0.75rem 1rem' }}>
                                            <div style={{ display: 'flex', gap: '0.3rem' }}>
                                                <button onClick={() => openEdit(u)} style={{ background: 'rgba(96,165,250,0.08)', border: '1px solid rgba(96,165,250,0.18)', borderRadius: '7px', color: '#60a5fa', cursor: 'pointer', padding: '0.3rem', display: 'flex' }}><Edit size={14} /></button>
                                                <button onClick={() => handleDeleteUser(u.id)} disabled={normalizeRole(u.role) === 'owner'} style={{ background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.18)', borderRadius: '7px', color: '#f87171', cursor: normalizeRole(u.role) === 'owner' ? 'not-allowed' : 'pointer', padding: '0.3rem', display: 'flex', opacity: normalizeRole(u.role) === 'owner' ? 0.3 : 1 }}><Trash2 size={14} /></button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {/* ── Mobile User Cards ── */}
            {isMobile && (
                <div>
                    {loading ? (
                        <div style={{ textAlign: 'center', padding: '3rem', color: 'rgba(255,255,255,0.3)', fontSize: '0.82rem' }}>Loading users...</div>
                    ) : users.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '3.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.875rem' }}>
                            <div style={{ width: '54px', height: '54px', borderRadius: '15px', background: 'rgba(167,139,250,0.06)', border: '1px dashed rgba(167,139,250,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Users size={22} color="rgba(167,139,250,0.3)" /></div>
                            <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.82rem', fontWeight: '600', margin: 0 }}>No users found.</p>
                            <button onClick={openAdd} style={{ padding: '0.5rem 1.25rem', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #a78bfa, #818cf8)', color: '#fff', fontWeight: '700', fontSize: '0.75rem', cursor: 'pointer' }}>+ Add First User</button>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                            {users.map(u => {
                                const role = normalizeRole(u.role);
                                const acc = getAccent(role);
                                const avatarC = getAvatarColor(u.full_name);
                                const initials = u.full_name?.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase() || '?';
                                const isOwner = role === 'owner';
                                const permCount = Object.values(u.permissions || {}).filter(Boolean).length;
                                return (
                                    <div key={u.id} style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(167,139,250,0.08)', borderRadius: '18px', overflow: 'hidden' }}>
                                        {/* top accent stripe */}
                                        <div style={{ height: '2px', background: `linear-gradient(90deg, ${acc.color}, transparent)` }} />
                                        <div style={{ padding: '0.875rem' }}>
                                            {/* Row 1: avatar + name + role badge + actions */}
                                            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.65rem' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flex: 1, minWidth: 0 }}>
                                                    <div style={{ width: '40px', height: '40px', borderRadius: '11px', background: `${avatarC}18`, border: `1px solid ${avatarC}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.82rem', fontWeight: '900', color: avatarC, flexShrink: 0 }}>
                                                        {isOwner ? <Crown size={16} color={avatarC} /> : initials}
                                                    </div>
                                                    <div style={{ flex: 1, minWidth: 0 }}>
                                                        <div style={{ fontWeight: '800', fontSize: '0.9rem', color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.full_name || '—'}</div>
                                                        <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.3)', fontWeight: '600', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.email}</div>
                                                    </div>
                                                </div>
                                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.3rem', flexShrink: 0 }}>
                                                    <RoleBadge role={role} />
                                                    <StatusDot status={u.status} />
                                                </div>
                                            </div>

                                            {/* Row 2: permissions count pill */}
                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem', marginBottom: '0.65rem' }}>
                                                <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '8px', padding: '0.35rem 0.5rem' }}>
                                                    <div style={{ fontSize: '0.5rem', fontWeight: '800', color: 'rgba(255,255,255,0.25)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Permissions</div>
                                                    <div style={{ fontSize: '0.82rem', fontWeight: '900', color: acc.color }}>{permCount || '—'} / {PERMS.length}</div>
                                                </div>
                                                <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '8px', padding: '0.35rem 0.5rem' }}>
                                                    <div style={{ fontSize: '0.5rem', fontWeight: '800', color: 'rgba(255,255,255,0.25)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Salary</div>
                                                    <div style={{ fontSize: '0.82rem', fontWeight: '900', color: '#fff' }}>{u.base_salary ? `Rs ${Number(u.base_salary).toLocaleString()}` : '—'}</div>
                                                </div>
                                            </div>

                                            {/* Row 3: action buttons */}
                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.4rem', borderTop: '1px solid rgba(255,255,255,0.04)', paddingTop: '0.6rem' }}>
                                                <button onClick={() => openEdit(u)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', padding: '0.55rem', borderRadius: '10px', border: '1px solid rgba(96,165,250,0.2)', background: 'rgba(96,165,250,0.06)', color: '#60a5fa', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}>
                                                    <Edit size={13} /> Edit & Permissions
                                                </button>
                                                <button onClick={() => handleDeleteUser(u.id)} disabled={isOwner} style={{ padding: '0.55rem 0.7rem', borderRadius: '10px', border: '1px solid rgba(248,113,113,0.2)', background: 'rgba(248,113,113,0.06)', color: '#f87171', cursor: isOwner ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', opacity: isOwner ? 0.3 : 1 }}>
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* ── Bottom Sheet Modal ── */}
            {showModal && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(16px)', zIndex: 10000, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} onClick={e => e.target === e.currentTarget && setShowModal(false)}>
                    <div style={{ width: '100%', maxWidth: '540px', background: 'linear-gradient(160deg, #13111f, #0d0c18)', border: '1px solid rgba(167,139,250,0.15)', borderRadius: '28px 28px 0 0', overflow: 'hidden', maxHeight: '94vh', display: 'flex', flexDirection: 'column', boxShadow: '0 -20px 60px rgba(0,0,0,0.6)' }}>

                        {/* Drag handle */}
                        <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '0.75rem', paddingBottom: '0.25rem', flexShrink: 0 }}>
                            <div style={{ width: '36px', height: '4px', borderRadius: '999px', background: 'rgba(255,255,255,0.15)' }} />
                        </div>

                        {/* Header */}
                        <div style={{ padding: '0.75rem 1.25rem 1rem', background: 'linear-gradient(135deg, rgba(167,139,250,0.09), rgba(129,140,248,0.04))', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, borderBottom: '1px solid rgba(167,139,250,0.1)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                <div style={{ width: '36px', height: '36px', borderRadius: '11px', background: 'linear-gradient(135deg, #a78bfa, #818cf8)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(167,139,250,0.4)' }}>
                                    <Shield size={17} color="#fff" strokeWidth={2.5} />
                                </div>
                                <div>
                                    <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: '900', color: '#fff', letterSpacing: '-0.01em' }}>{formData.id ? 'Edit User' : 'Add New User'}</h2>
                                    <p style={{ margin: 0, fontSize: '0.6rem', color: 'rgba(255,255,255,0.35)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px' }}>User Access & Permissions</p>
                                </div>
                            </div>
                            <button onClick={() => { setShowModal(false); setErrorMsg(''); }} style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '9px', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', padding: '0.4rem', display: 'flex', transition: 'all 0.2s' }}><X size={18} /></button>
                        </div>

                        {/* Body */}
                        <div style={{ padding: isMobile ? '1rem' : '1.25rem', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {/* Name */}
                            <div>
                                <FL required>Full Name</FL>
                                <div style={{ position: 'relative' }}>
                                    <User size={14} style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.25)', pointerEvents: 'none' }} />
                                    <input name="name" style={{ ...inputSt, paddingLeft: '2.25rem' }} placeholder="John Doe" value={formData.name} onChange={handleInputChange} />
                                </div>
                            </div>
                            {/* Email */}
                            <div>
                                <FL required>Email Address</FL>
                                <div style={{ position: 'relative' }}>
                                    <Mail size={14} style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.25)', pointerEvents: 'none' }} />
                                    <input type="email" name="email" style={{ ...inputSt, paddingLeft: '2.25rem' }} placeholder="user@company.com" value={formData.email} onChange={handleInputChange} />
                                </div>
                            </div>
                            {/* Salary */}
                            <div>
                                <FL>Monthly Base Salary (Rs)</FL>
                                <div style={{ position: 'relative' }}>
                                    <DollarSign size={14} style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.25)', pointerEvents: 'none' }} />
                                    <input type="number" name="base_salary" style={{ ...inputSt, paddingLeft: '2.25rem' }} placeholder="e.g. 50000" value={formData.base_salary} onChange={handleInputChange} />
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '0.875rem' }}>
                                <div>
                                    <FL required>Role</FL>
                                    <select name="role" style={{ ...inputSt, appearance: 'auto' }} value={formData.role} onChange={handleInputChange}>
                                        <option value="admin">Administrator</option>
                                        <option value="staff">Staff Member</option>
                                    </select>
                                </div>
                                {formData.id ? (
                                    <div>
                                        <FL>Status</FL>
                                        <select name="status" style={{ ...inputSt, appearance: 'auto' }} value={formData.status} onChange={handleInputChange}>
                                            <option value="Active">Active</option>
                                            <option value="Inactive">Inactive</option>
                                            <option value="Invited">Invited</option>
                                        </select>
                                    </div>
                                ) : null}
                            </div>

                            {!formData.id && (
                                <div style={{ padding: '0.75rem 0.875rem', background: 'rgba(96,165,250,0.06)', border: '1px solid rgba(96,165,250,0.2)', borderRadius: '12px', fontSize: '0.72rem', color: '#93c5fd', fontWeight: '600', lineHeight: '1.5' }}>
                                    ℹ️ This member must sign up using this email to join your business automatically.
                                </div>
                            )}

                            {/* Permissions section */}
                            <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px', overflow: 'hidden' }}>
                                <div style={{ padding: '0.875rem', borderBottom: '1px solid rgba(255,255,255,0.04)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.01)' }}>
                                    <div>
                                        <div style={{ fontSize: '0.65rem', fontWeight: '800', color: 'rgba(167,139,250,0.9)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '0.1rem' }}>Permissions</div>
                                        <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', fontWeight: '600' }}>{grantedCount} / {PERMS.length} granted</div>
                                    </div>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                                        <span style={{ fontSize: '0.7rem', fontWeight: '800', color: allGranted ? '#a78bfa' : 'rgba(255,255,255,0.3)', transition: 'color 0.2s' }}>Grant All</span>
                                        <div onClick={() => handleToggleAllPermissions(!allGranted)} style={{ width: '38px', height: '22px', borderRadius: '999px', background: allGranted ? 'linear-gradient(135deg, #a78bfa, #818cf8)' : 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer', position: 'relative', transition: 'all 0.2s', boxShadow: allGranted ? '0 0 10px rgba(167,139,250,0.4)' : 'none' }}>
                                            <div style={{ position: 'absolute', top: '2px', left: allGranted ? '18px' : '2px', width: '16px', height: '16px', borderRadius: '50%', background: '#fff', transition: 'left 0.2s' }} />
                                        </div>
                                    </label>
                                </div>
                                <div style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                                    {PERMS.map(p => {
                                        const granted = formData.permissions[p.key];
                                        return (
                                            <label key={p.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: isMobile ? '0.75rem 0.875rem' : '0.6rem 0.875rem', background: granted ? 'rgba(167,139,250,0.08)' : 'rgba(255,255,255,0.02)', border: `1px solid ${granted ? 'rgba(167,139,250,0.2)' : 'rgba(255,255,255,0.04)'}`, borderRadius: '12px', cursor: 'pointer', transition: 'all 0.2s', boxShadow: granted ? '0 4px 12px rgba(167,139,250,0.05)' : 'none' }}>
                                                <span style={{ fontSize: '0.78rem', fontWeight: granted ? '700' : '600', color: granted ? '#fff' : 'rgba(255,255,255,0.5)', transition: 'color 0.2s' }}>{p.label}</span>
                                                <div onClick={() => handleInputChange({ target: { name: p.key, type: 'checkbox', checked: !granted } })} style={{ width: '22px', height: '22px', borderRadius: '7px', background: granted ? 'linear-gradient(135deg, #a78bfa, #818cf8)' : 'rgba(0,0,0,0.2)', border: `1px solid ${granted ? 'rgba(167,139,250,0.5)' : 'rgba(255,255,255,0.1)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, cursor: 'pointer', transition: 'all 0.15s', boxShadow: granted ? '0 2px 8px rgba(167,139,250,0.4)' : 'inset 0 2px 4px rgba(0,0,0,0.2)' }}>
                                                    {granted && <span style={{ color: '#fff', fontSize: '13px', fontWeight: '900', lineHeight: 1 }}>✓</span>}
                                                </div>
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div style={{ padding: isMobile ? '1rem' : '1.25rem', borderTop: '1px solid rgba(255,255,255,0.05)', flexShrink: 0, background: 'rgba(0,0,0,0.2)' }}>
                            {errorMsg && <div style={{ marginBottom: '0.8rem', padding: '0.75rem 1rem', borderRadius: '12px', background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)', color: '#f87171', fontSize: '0.75rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>⚠️ {errorMsg}</div>}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                <button onClick={() => { setShowModal(false); setErrorMsg(''); }} style={{ padding: '0.85rem', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.03)', color: 'rgba(255,255,255,0.7)', fontWeight: '800', fontSize: '0.82rem', cursor: 'pointer', transition: 'all 0.2s' }}>Cancel</button>
                                <button onClick={handleSaveUser} disabled={saving} style={{ padding: '0.85rem', borderRadius: '14px', border: 'none', background: 'linear-gradient(135deg, #a78bfa, #818cf8)', color: '#fff', fontWeight: '900', fontSize: '0.82rem', cursor: saving ? 'not-allowed' : 'pointer', boxShadow: '0 8px 20px rgba(167,139,250,0.4)', opacity: saving ? 0.7 : 1, transition: 'all 0.2s', transform: saving ? 'scale(0.98)' : 'scale(1)' }}>
                                    {saving ? 'Saving...' : formData.id ? '✓ Update User' : '+ Create User'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UserAdmin;
