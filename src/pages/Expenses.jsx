import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Plus, Filter, Edit, Trash2, X, Check, XCircle, AlertTriangle, Receipt, TrendingDown } from 'lucide-react';
import { expenseService } from '../services/expenseService';
import { useAuth } from '../AuthContext';

/* ── Helpers ── */
const STATUS_STYLE = {
    Approved: { bg: 'rgba(74,222,128,0.1)', border: 'rgba(74,222,128,0.22)', color: '#4ade80' },
    Pending: { bg: 'rgba(251,191,36,0.1)', border: 'rgba(251,191,36,0.22)', color: '#fbbf24' },
    Rejected: { bg: 'rgba(248,113,113,0.1)', border: 'rgba(248,113,113,0.22)', color: '#f87171' },
};
const getStatus = (s) => STATUS_STYLE[s] || STATUS_STYLE.Approved;

const StatusBadge = ({ status = 'Approved' }) => {
    const s = getStatus(status);
    return <span style={{ padding: '0.15rem 0.5rem', borderRadius: '8px', fontSize: '0.6rem', fontWeight: '800', background: s.bg, border: `1px solid ${s.border}`, color: s.color, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{status}</span>;
};

const CAT_COLORS = { 'Office Rent': '#60a5fa', 'Internet & Utilities': '#34d399', 'Staff Payroll': '#a78bfa', 'Inventory Purchase': '#fbbf24', 'Marketing & Ads': '#f472b6', 'Fuel & Travel': '#fb923c', 'Repair & Maintenance': '#f87171', 'Misc': '#94a3b8' };
const getCatColor = (cat) => CAT_COLORS[cat] || '#94a3b8';

const FL = ({ children, required }) => (
    <label style={{ display: 'block', fontSize: '0.62rem', fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '0.4rem' }}>
        {children}{required && <span style={{ color: '#f87171', marginLeft: '2px' }}>*</span>}
    </label>
);
const inputSt = { width: '100%', padding: '0.65rem 0.875rem', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', color: '#fff', fontSize: '0.82rem', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' };
const CATS = ['Office Rent', 'Internet & Utilities', 'Staff Payroll', 'Inventory Purchase', 'Marketing & Ads', 'Fuel & Travel', 'Repair & Maintenance', 'Misc'];
const EMPTY_FORM = { title: '', category: '', amount: '', date: new Date().toISOString().split('T')[0], notes: '' };

const Expenses = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [showModal, setShowModal] = useState(false);
    const [showRejectionModal, setShowRejectionModal] = useState(false);
    const [selectedExpense, setSelectedExpense] = useState(null);
    const [rejectionReason, setRejectionReason] = useState('');
    const [expenses, setExpenses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [filterCategory, setFilterCategory] = useState('');
    const [filterPeriod, setFilterPeriod] = useState('This Month');
    const { user, userRole, businessId } = useAuth();

    useEffect(() => { if (businessId) fetchExpenses(); }, [businessId]);

    useEffect(() => {
        const p = new URLSearchParams(location.search);
        if (p.get('action') === 'add') {
            setFormData(EMPTY_FORM); setShowModal(true);
            navigate(location.pathname, { replace: true });
        }
    }, [location.search]);

    const fetchExpenses = async () => {
        try { setExpenses(await expenseService.getExpenses(businessId)); }
        catch (e) { console.error('Failed to fetch expenses', e); }
        finally { setLoading(false); }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleEditExpense = (expense) => { setFormData(expense); setShowModal(true); };

    const handleSaveExpense = async () => {
        if (!formData.title || !formData.category || !formData.amount) return alert('Please fill in title, category, and amount.');
        setSaving(true);
        try {
            const payload = { title: formData.title, category: formData.category, amount: Number(formData.amount), date: formData.date, notes: formData.notes };
            if (formData.id) {
                const updated = await expenseService.updateExpense(formData.id, payload);
                setExpenses(expenses.map(e => e.id === formData.id ? updated : e));
            } else {
                const newE = await expenseService.addExpense(payload, businessId, userRole);
                setExpenses([newE, ...expenses]);
            }
            setShowModal(false); setFormData(EMPTY_FORM);
        } catch (e) { console.error('Failed to save expense', e); alert('Failed to save expense.'); }
        finally { setSaving(false); }
    };

    const handleDeleteExpense = async (id) => {
        if (!window.confirm('Delete this expense?')) return;
        try { await expenseService.deleteExpense(id); setExpenses(expenses.filter(e => e.id !== id)); }
        catch (e) { console.error('Failed to delete expense', e); alert('Failed to delete.'); }
    };

    const handleApprove = async (id) => {
        try { setExpenses(expenses.map(e => e.id === id ? { ...e, status: 'Approved' } : e)); await expenseService.approveExpense(id, user.id); fetchExpenses(); }
        catch (e) { alert('Approval failed: ' + e.message); }
    };

    const handleReject = async () => {
        if (!rejectionReason) return alert('Please provide a reason.');
        try {
            await expenseService.rejectExpense(selectedExpense.id, user.id, rejectionReason);
            fetchExpenses(); setShowRejectionModal(false); setRejectionReason('');
        } catch (e) { alert('Rejection failed: ' + e.message); }
    };

    /* KPIs */
    const totalAmt = expenses.reduce((s, e) => s + (e.amount || 0), 0);
    const approved = expenses.filter(e => e.status === 'Approved' || !e.status).length;
    const pending = expenses.filter(e => e.status === 'Pending').length;
    const rejected = expenses.filter(e => e.status === 'Rejected').length;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '3rem' }}>

            {/* ── Premium Header ── */}
            <div style={{ background: 'linear-gradient(135deg, rgba(248,113,113,0.07), rgba(251,191,36,0.03))', border: '1px solid rgba(248,113,113,0.12)', borderRadius: '20px', padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'linear-gradient(135deg, #f87171, #f43f5e)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 16px rgba(248,113,113,0.3)' }}>
                        <Receipt size={18} color="#fff" strokeWidth={2.5} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '1.1rem', fontWeight: '900', margin: 0, color: '#fff', letterSpacing: '-0.02em' }}>Expenses</h1>
                        <p style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', margin: 0, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{expenses.length} Records · Cost Tracking</p>
                    </div>
                </div>
                <button onClick={() => { setFormData(EMPTY_FORM); setShowModal(true); }} style={{ padding: '0.55rem 1rem', borderRadius: '12px', border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg, #f87171, #f43f5e)', color: '#fff', fontWeight: '800', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.4rem', boxShadow: '0 4px 14px rgba(248,113,113,0.3)' }}>
                    <Plus size={15} /> Add Expense
                </button>
            </div>

            {/* ── KPI strip ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '0.55rem' }}>
                {[
                    { label: 'Total', val: 'Rs ' + (totalAmt >= 1000 ? (totalAmt / 1000).toFixed(1) + 'K' : totalAmt.toLocaleString()), color: '#f87171', bg: 'rgba(248,113,113,0.08)', border: 'rgba(248,113,113,0.15)' },
                    { label: 'Approved', val: approved, color: '#4ade80', bg: 'rgba(74,222,128,0.08)', border: 'rgba(74,222,128,0.15)' },
                    { label: 'Pending', val: pending, color: '#fbbf24', bg: 'rgba(251,191,36,0.08)', border: 'rgba(251,191,36,0.15)' },
                    { label: 'Rejected', val: rejected, color: '#f87171', bg: 'rgba(248,113,113,0.08)', border: 'rgba(248,113,113,0.15)' },
                ].map(k => (
                    <div key={k.label} style={{ background: k.bg, border: `1px solid ${k.border}`, borderRadius: '14px', padding: '0.6rem 0.75rem' }}>
                        <div style={{ fontSize: '0.52rem', fontWeight: '800', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.2rem' }}>{k.label}</div>
                        <div style={{ fontSize: totalAmt >= 1000 && k.label === 'Total' ? '0.88rem' : '1rem', fontWeight: '900', color: k.color, letterSpacing: '-0.02em' }}>{k.val}</div>
                    </div>
                ))}
            </div>

            {/* ── Filters row ── */}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} style={{ flex: 1, minWidth: '120px', padding: '0.55rem 0.75rem', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '11px', color: 'rgba(255,255,255,0.6)', fontSize: '0.75rem', fontWeight: '700', outline: 'none', fontFamily: 'inherit', appearance: 'auto' }}>
                    <option value="">All Categories</option>
                    {CATS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <select value={filterPeriod} onChange={e => setFilterPeriod(e.target.value)} style={{ flex: 1, minWidth: '110px', padding: '0.55rem 0.75rem', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '11px', color: 'rgba(255,255,255,0.6)', fontSize: '0.75rem', fontWeight: '700', outline: 'none', fontFamily: 'inherit', appearance: 'auto' }}>
                    <option>This Month</option>
                    <option>Last Month</option>
                    <option>This Year</option>
                    <option>All Time</option>
                </select>
            </div>

            {/* ── Desktop Table ── */}
            <div className="card desktop-only" style={{ padding: 0, overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                            {['Title', 'Category', 'Amount', 'Date', 'Status', 'Actions'].map(h => (
                                <th key={h} style={{ padding: '0.75rem 1rem', fontSize: '0.65rem', fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>Loading expenses...</td></tr>
                        ) : expenses.length === 0 ? (
                            <tr><td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>No expenses recorded yet.</td></tr>
                        ) : expenses.filter(e => !filterCategory || e.category === filterCategory).map(exp => (
                            <tr key={exp.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                                <td style={{ padding: '0.75rem 1rem' }}>
                                    <div style={{ fontWeight: '700', fontSize: '0.82rem', color: '#fff' }}>{exp.title}</div>
                                    {exp.rejection_reason && <div style={{ fontSize: '0.65rem', color: '#f87171', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><AlertTriangle size={10} />{exp.rejection_reason}</div>}
                                </td>
                                <td style={{ padding: '0.75rem 1rem' }}>
                                    <span style={{ padding: '0.15rem 0.45rem', background: `${getCatColor(exp.category)}15`, border: `1px solid ${getCatColor(exp.category)}30`, borderRadius: '7px', fontSize: '0.65rem', fontWeight: '700', color: getCatColor(exp.category) }}>{exp.category}</span>
                                </td>
                                <td style={{ padding: '0.75rem 1rem', fontSize: '0.82rem', fontWeight: '800', color: '#f87171' }}>Rs {(exp.amount || 0).toLocaleString()}</td>
                                <td style={{ padding: '0.75rem 1rem', fontSize: '0.72rem', color: 'rgba(255,255,255,0.4)', fontWeight: '600' }}>{exp.date}</td>
                                <td style={{ padding: '0.75rem 1rem' }}><StatusBadge status={exp.status} /></td>
                                <td style={{ padding: '0.75rem 1rem' }}>
                                    <div style={{ display: 'flex', gap: '0.3rem' }}>
                                        {exp.status === 'Pending' && userRole !== 'staff' && (<>
                                            <button onClick={() => handleApprove(exp.id)} style={{ background: 'rgba(74,222,128,0.1)', border: '1px solid rgba(74,222,128,0.2)', borderRadius: '7px', color: '#4ade80', cursor: 'pointer', padding: '0.3rem', display: 'flex' }} title="Approve"><Check size={13} /></button>
                                            <button onClick={() => { setSelectedExpense(exp); setShowRejectionModal(true); }} style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.2)', borderRadius: '7px', color: '#f87171', cursor: 'pointer', padding: '0.3rem', display: 'flex' }} title="Reject"><XCircle size={13} /></button>
                                        </>)}
                                        <button onClick={() => handleEditExpense(exp)} style={{ background: 'rgba(96,165,250,0.08)', border: '1px solid rgba(96,165,250,0.18)', borderRadius: '7px', color: '#60a5fa', cursor: 'pointer', padding: '0.3rem', display: 'flex' }}><Edit size={13} /></button>
                                        <button onClick={() => handleDeleteExpense(exp.id)} style={{ background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.18)', borderRadius: '7px', color: '#f87171', cursor: 'pointer', padding: '0.3rem', display: 'flex' }}><Trash2 size={13} /></button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* ── Mobile Expense Cards ── */}
            <div className="mobile-only">
                {loading ? (
                    <div style={{ textAlign: 'center', padding: '3rem', color: 'rgba(255,255,255,0.3)', fontSize: '0.82rem' }}>Loading expenses...</div>
                ) : expenses.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.875rem' }}>
                        <div style={{ width: '54px', height: '54px', borderRadius: '15px', background: 'rgba(248,113,113,0.06)', border: '1px dashed rgba(248,113,113,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Receipt size={22} color="rgba(248,113,113,0.3)" /></div>
                        <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.82rem', fontWeight: '600', margin: 0 }}>No expenses recorded yet.</p>
                        <button onClick={() => { setFormData(EMPTY_FORM); setShowModal(true); }} style={{ padding: '0.5rem 1.25rem', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #f87171, #f43f5e)', color: '#fff', fontWeight: '700', fontSize: '0.75rem', cursor: 'pointer' }}>+ Add First Expense</button>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                        {expenses.filter(e => !filterCategory || e.category === filterCategory).map(exp => {
                            const ss = getStatus(exp.status || 'Approved');
                            const catColor = getCatColor(exp.category);
                            return (
                                <div key={exp.id} style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(248,113,113,0.07)', borderRadius: '18px', overflow: 'hidden' }}>
                                    {/* top stripe */}
                                    <div style={{ height: '2px', background: `linear-gradient(90deg, ${ss.color}, transparent)` }} />
                                    <div style={{ padding: '0.875rem' }}>
                                        {/* Row 1: title + amount + badge */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.6rem' }}>
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{ fontWeight: '800', fontSize: '0.9rem', color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{exp.title}</div>
                                                <span style={{ display: 'inline-block', marginTop: '2px', padding: '0.1rem 0.4rem', background: `${catColor}12`, border: `1px solid ${catColor}25`, borderRadius: '6px', fontSize: '0.6rem', fontWeight: '800', color: catColor }}>{exp.category}</span>
                                            </div>
                                            <div style={{ textAlign: 'right', flexShrink: 0, marginLeft: '0.5rem' }}>
                                                <div style={{ fontSize: '1rem', fontWeight: '900', color: '#f87171' }}>Rs {(exp.amount || 0).toLocaleString()}</div>
                                                <StatusBadge status={exp.status || 'Approved'} />
                                            </div>
                                        </div>

                                        {/* rejection reason */}
                                        {exp.rejection_reason && (
                                            <div style={{ fontSize: '0.68rem', color: '#f87171', marginBottom: '0.5rem', padding: '0.4rem 0.6rem', background: 'rgba(248,113,113,0.06)', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                                                <AlertTriangle size={11} />{exp.rejection_reason}
                                            </div>
                                        )}

                                        {/* Row 2: date + notes */}
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem', marginBottom: '0.6rem' }}>
                                            <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '8px', padding: '0.3rem 0.5rem' }}>
                                                <div style={{ fontSize: '0.5rem', fontWeight: '800', color: 'rgba(255,255,255,0.25)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>Date</div>
                                                <div style={{ fontSize: '0.72rem', fontWeight: '700', color: 'rgba(255,255,255,0.5)' }}>{exp.date}</div>
                                            </div>
                                            {exp.notes && (
                                                <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '8px', padding: '0.3rem 0.5rem' }}>
                                                    <div style={{ fontSize: '0.5rem', fontWeight: '800', color: 'rgba(255,255,255,0.25)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>Notes</div>
                                                    <div style={{ fontSize: '0.68rem', fontWeight: '600', color: 'rgba(255,255,255,0.4)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{exp.notes}</div>
                                                </div>
                                            )}
                                        </div>

                                        {/* Row 3: action buttons */}
                                        <div style={{ display: 'flex', gap: '0.4rem', borderTop: '1px solid rgba(255,255,255,0.04)', paddingTop: '0.6rem' }}>
                                            {exp.status === 'Pending' && userRole !== 'staff' && (<>
                                                <button onClick={() => handleApprove(exp.id)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', padding: '0.45rem 0.65rem', borderRadius: '9px', border: '1px solid rgba(74,222,128,0.22)', background: 'rgba(74,222,128,0.07)', color: '#4ade80', fontSize: '0.68rem', fontWeight: '700', cursor: 'pointer' }}><Check size={12} />Approve</button>
                                                <button onClick={() => { setSelectedExpense(exp); setShowRejectionModal(true); }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', padding: '0.45rem 0.65rem', borderRadius: '9px', border: '1px solid rgba(248,113,113,0.22)', background: 'rgba(248,113,113,0.07)', color: '#f87171', fontSize: '0.68rem', fontWeight: '700', cursor: 'pointer' }}><XCircle size={12} />Reject</button>
                                            </>)}
                                            <button onClick={() => handleEditExpense(exp)} style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.45rem 0.65rem', borderRadius: '9px', border: '1px solid rgba(96,165,250,0.2)', background: 'rgba(96,165,250,0.06)', color: '#60a5fa', fontSize: '0.68rem', fontWeight: '700', cursor: 'pointer' }}><Edit size={12} />Edit</button>
                                            <button onClick={() => handleDeleteExpense(exp.id)} style={{ display: 'flex', alignItems: 'center', padding: '0.45rem 0.5rem', borderRadius: '9px', border: '1px solid rgba(248,113,113,0.2)', background: 'rgba(248,113,113,0.06)', color: '#f87171', cursor: 'pointer' }}><Trash2 size={13} /></button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* ── Add/Edit Expense Bottom Sheet ── */}
            {showModal && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(12px)', zIndex: 10000, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} onClick={e => e.target === e.currentTarget && setShowModal(false)}>
                    <div style={{ width: '100%', maxWidth: '520px', background: 'linear-gradient(145deg, #1a0f0f, #100a0a)', border: '1px solid rgba(248,113,113,0.12)', borderRadius: '24px 24px 0 0', overflow: 'hidden', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
                        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'linear-gradient(90deg, rgba(248,113,113,0.07), transparent)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                <div style={{ width: '30px', height: '30px', borderRadius: '9px', background: 'linear-gradient(135deg, #f87171, #f43f5e)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Receipt size={15} color="#fff" /></div>
                                <h2 style={{ margin: 0, fontSize: '0.95rem', fontWeight: '900', color: '#fff' }}>{formData.id ? 'Edit Expense' : 'Add Expense'}</h2>
                            </div>
                            <button onClick={() => setShowModal(false)} style={{ background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: '8px', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', padding: '0.35rem', display: 'flex' }}><X size={18} /></button>
                        </div>
                        <div style={{ padding: '1.25rem', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                            <div><FL required>Title</FL><input name="title" style={inputSt} placeholder="e.g. Office electricity bill" value={formData.title} onChange={handleInputChange} /></div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                <div>
                                    <FL required>Category</FL>
                                    <select name="category" style={{ ...inputSt, appearance: 'auto' }} value={formData.category} onChange={handleInputChange}>
                                        <option value="">Select</option>
                                        {CATS.map(c => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>
                                <div><FL required>Amount (Rs)</FL><input type="number" name="amount" style={inputSt} placeholder="0" value={formData.amount} onChange={handleInputChange} /></div>
                            </div>
                            <div><FL>Date</FL><input type="date" name="date" style={inputSt} value={formData.date} onChange={handleInputChange} /></div>
                            <div><FL>Notes</FL><textarea name="notes" style={{ ...inputSt, minHeight: '64px', resize: 'vertical' }} placeholder="Optional notes..." value={formData.notes} onChange={handleInputChange} /></div>
                        </div>
                        <div style={{ padding: '1rem 1.25rem', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', flexShrink: 0 }}>
                            <button onClick={() => setShowModal(false)} style={{ padding: '0.75rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.6)', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer' }}>Cancel</button>
                            <button onClick={handleSaveExpense} disabled={saving} style={{ padding: '0.75rem', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #f87171, #f43f5e)', color: '#fff', fontWeight: '800', fontSize: '0.82rem', cursor: saving ? 'not-allowed' : 'pointer', boxShadow: '0 4px 14px rgba(248,113,113,0.3)', opacity: saving ? 0.7 : 1 }}>
                                {saving ? 'Saving...' : formData.id ? '✓ Update' : '+ Save Expense'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Rejection Reason Modal ── */}
            {showRejectionModal && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(12px)', zIndex: 10001, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} onClick={e => e.target === e.currentTarget && setShowRejectionModal(false)}>
                    <div style={{ width: '100%', maxWidth: '460px', background: 'linear-gradient(145deg, #1a0a0a, #120808)', border: '1px solid rgba(248,113,113,0.15)', borderRadius: '24px 24px 0 0', overflow: 'hidden' }}>
                        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'rgba(248,113,113,0.15)', border: '1px solid rgba(248,113,113,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><XCircle size={14} color="#f87171" /></div>
                                <h2 style={{ margin: 0, fontSize: '0.9rem', fontWeight: '800', color: '#fff' }}>Reject Expense</h2>
                            </div>
                            <button onClick={() => setShowRejectionModal(false)} style={{ background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: '8px', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', padding: '0.3rem', display: 'flex' }}><X size={16} /></button>
                        </div>
                        <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)', margin: 0, fontWeight: '600' }}>Please provide a reason for rejecting "<strong style={{ color: '#fff' }}>{selectedExpense?.title}</strong>".</p>
                            <textarea value={rejectionReason} onChange={e => setRejectionReason(e.target.value)} style={{ ...inputSt, minHeight: '90px', resize: 'vertical' }} placeholder="Reason for rejection..." />
                        </div>
                        <div style={{ padding: '0 1.25rem 1.25rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                            <button onClick={() => setShowRejectionModal(false)} style={{ padding: '0.75rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.6)', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer' }}>Cancel</button>
                            <button onClick={handleReject} style={{ padding: '0.75rem', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #f87171, #f43f5e)', color: '#fff', fontWeight: '800', fontSize: '0.82rem', cursor: 'pointer', boxShadow: '0 4px 12px rgba(248,113,113,0.25)' }}>Reject Expense</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Expenses;
