import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Plus, Eye, CheckCircle, FileText, X, Trash2, Landmark, ArrowDownLeft, ArrowUpRight, Check, Activity, Wallet } from 'lucide-react';
import { loanService } from '../services/loanService';
import { pdfService } from '../services/pdfService';
import { useAuth } from '../AuthContext';
import { useSettings } from '../SettingsContext';

/* ── Helpers ── */
const STATUS_STYLE = {
    Settled: { color: '#4ade80', bg: 'rgba(74,222,128,0.1)', border: 'rgba(74,222,128,0.2)' },
    Active: { color: '#fbbf24', bg: 'rgba(251,191,36,0.1)', border: 'rgba(251,191,36,0.2)' },
    Overdue: { color: '#f87171', bg: 'rgba(248,113,113,0.1)', border: 'rgba(248,113,113,0.2)' },
};
const getStatus = (s) => STATUS_STYLE[s] || STATUS_STYLE.Active;

const StatusBadge = ({ status = 'Active', size = 'md' }) => {
    const s = getStatus(status);
    return (
        <span style={{
            padding: size === 'sm' ? '0.15rem 0.4rem' : '0.2rem 0.6rem',
            borderRadius: '8px',
            fontSize: size === 'sm' ? '0.65rem' : '0.75rem',
            fontWeight: '800',
            background: s.bg,
            border: `1px solid ${s.border}`,
            color: s.color,
            textTransform: 'uppercase',
            display: 'inline-block'
        }}>
            {status}
        </span>
    );
};

const FL = ({ children, required }) => (
    <label style={{ display: 'block', fontSize: '0.62rem', fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '0.4rem' }}>
        {children}{required && <span style={{ color: '#f87171', marginLeft: '2px' }}>*</span>}
    </label>
);
const inputSt = { width: '100%', padding: '0.65rem 0.875rem', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', color: '#fff', fontSize: '0.82rem', outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box' };
const EMPTY_FORM = { party_name: '', total_amount: '', paid_amount: '0', due_date: new Date().toISOString().split('T')[0], type: 'Borrowed', status: 'Active' };

const Loans = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [activeTab, setActiveTab] = useState('borrowed'); // 'borrowed' or 'given'
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showAddModal, setShowAddModal] = useState(false);
    const [showInstallmentModal, setShowInstallmentModal] = useState(false);
    const [installmentAmount, setInstallmentAmount] = useState('');
    const [selectedLoan, setSelectedLoan] = useState(null);
    const [loans, setLoans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState(EMPTY_FORM);

    const { businessId } = useAuth();
    const { settings } = useSettings();

    useEffect(() => { if (businessId) fetchLoans(); }, [businessId]);

    useEffect(() => {
        const p = new URLSearchParams(location.search);
        if (p.get('action') === 'add') {
            setShowAddModal(true); navigate(location.pathname, { replace: true });
        }
    }, [location.search]);

    const fetchLoans = async () => {
        try { setLoans(await loanService.getLoans(businessId)); }
        catch (e) { console.error('Failed to fetch loans', e); }
        finally { setLoading(false); }
    };

    const currentList = (loans._filter ? loans : loans).filter(l => l.type.toLowerCase() === activeTab);

    const handleViewDetail = (loan) => { setSelectedLoan(loan); setShowDetailModal(true); };

    const handleInputChange = (e) => setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));

    const handleAddLoan = async () => {
        if (!formData.party_name || !formData.total_amount) return alert('Please fill in the Party Name and Total Amount.');
        setSaving(true);
        try {
            const payload = { ...formData, type: activeTab === 'borrowed' ? 'Borrowed' : 'Given', total_amount: Number(formData.total_amount), paid_amount: Number(formData.paid_amount) };
            const newLoan = await loanService.addLoan(payload, businessId);
            setLoans([newLoan, ...loans]);
            setShowAddModal(false); setFormData(EMPTY_FORM);
        } catch (e) { console.error('Failed to add loan', e); alert('Failed to save loan.'); }
        finally { setSaving(false); }
    };

    const handleGeneratePDF = () => { if (selectedLoan) pdfService.generateLoanSummary(selectedLoan, settings); };

    const handleAddInstallment = async () => {
        if (!installmentAmount || isNaN(installmentAmount) || Number(installmentAmount) <= 0) return alert('Please enter a valid installment amount.');
        setSaving(true);
        try {
            const newPaid = Number(selectedLoan.paid_amount) + Number(installmentAmount);
            const remaining = Number(selectedLoan.total_amount) - newPaid;
            const newStatus = remaining <= 0 ? 'Settled' : 'Active';
            const updated = await loanService.updateLoan(selectedLoan.id, { paid_amount: newPaid, status: newStatus });
            setLoans(loans.map(l => l.id === updated.id ? updated : l));
            setSelectedLoan(updated); setShowInstallmentModal(false); setInstallmentAmount('');
        } catch (e) { console.error('Failed to add installment', e); alert('Failed to save installment.'); }
        finally { setSaving(false); }
    };

    const handleDeleteLoan = async (id) => {
        if (!window.confirm('Are you sure you want to delete this loan record? This action cannot be undone.')) return;
        try { await loanService.deleteLoan(id); setLoans(loans.filter(l => l.id !== id)); }
        catch (e) { console.error('Failed to delete loan', e); alert('Failed to delete.'); }
    };

    const tColors = activeTab === 'borrowed' ? { gradient: 'linear-gradient(135deg, #fbbf24, #d97706)', shadow: 'rgba(251,191,36,0.3)', light: 'rgba(251,191,36,0.15)', text: '#fbbf24', border: 'rgba(251,191,36,0.2)' } : { gradient: 'linear-gradient(135deg, #10b981, #059669)', shadow: 'rgba(16,185,129,0.3)', light: 'rgba(16,185,129,0.15)', text: '#10b981', border: 'rgba(16,185,129,0.2)' };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '3rem' }}>

            {/* ── Premium Header & Tabs ── */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', background: 'linear-gradient(145deg, rgba(255,255,255,0.03), rgba(255,255,255,0.01))', padding: '1rem 1.25rem', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: tColors.gradient, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 4px 14px ${tColors.shadow}` }}>
                        <Landmark size={20} color="#fff" strokeWidth={2.5} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '1.15rem', fontWeight: '900', margin: 0, color: '#fff', letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            Loan Management
                        </h1>
                        <p style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', margin: 0, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{currentList.length} Records</p>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    {/* Pill Tabs */}
                    <div style={{ display: 'flex', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '14px', padding: '0.2rem' }}>
                        <button onClick={() => setActiveTab('borrowed')} style={{ padding: '0.45rem 1rem', borderRadius: '10px', border: 'none', background: activeTab === 'borrowed' ? 'rgba(255,255,255,0.08)' : 'transparent', color: activeTab === 'borrowed' ? '#a3e635' : 'rgba(255,255,255,0.5)', fontWeight: '800', fontSize: '0.75rem', cursor: 'pointer', transition: 'all 0.2s ease', display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                            <ArrowDownLeft size={14} /> Borrowed
                        </button>
                        <button onClick={() => setActiveTab('given')} style={{ padding: '0.45rem 1rem', borderRadius: '10px', border: 'none', background: activeTab === 'given' ? 'rgba(255,255,255,0.08)' : 'transparent', color: activeTab === 'given' ? '#60a5fa' : 'rgba(255,255,255,0.5)', fontWeight: '800', fontSize: '0.75rem', cursor: 'pointer', transition: 'all 0.2s ease', display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                            <ArrowUpRight size={14} /> Given
                        </button>
                    </div>

                    <button onClick={() => { setFormData(EMPTY_FORM); setShowAddModal(true); }} style={{ padding: '0.55rem 1rem', borderRadius: '12px', border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg, #bef264, #a3e635)', color: '#1a1a1a', fontWeight: '800', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.4rem', boxShadow: '0 4px 14px rgba(163,230,53,0.3)' }}>
                        <Plus size={16} strokeWidth={3} /> {activeTab === 'borrowed' ? 'Record Borrowed' : 'Give Loan'}
                    </button>
                </div>
            </div>

            {/* ── Desktop Table ── */}
            <div className="card desktop-only" style={{ padding: 0, overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                            {['Person / Entity', 'Total Amount', 'Paid / Received', 'Remaining', 'Due Date', 'Status', 'Actions'].map(h => (
                                <th key={h} style={{ padding: '0.75rem 1rem', fontSize: '0.65rem', fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan="7" style={{ padding: '3rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>Loading loans...</td></tr>
                        ) : currentList.length === 0 ? (
                            <tr><td colSpan="7" style={{ padding: '3rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>No {activeTab} loans found.</td></tr>
                        ) : currentList.map(loan => {
                            const remaining = loan.total_amount - loan.paid_amount;
                            return (
                                <tr key={loan.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                                    <td style={{ padding: '0.75rem 1rem', fontWeight: '800', fontSize: '0.82rem', color: '#fff' }}>{loan.party_name}</td>
                                    <td style={{ padding: '0.75rem 1rem', fontWeight: '700', fontSize: '0.82rem' }}>Rs {loan.total_amount.toLocaleString()}</td>
                                    <td style={{ padding: '0.75rem 1rem', fontWeight: '700', fontSize: '0.82rem', color: '#4ade80' }}>Rs {loan.paid_amount.toLocaleString()}</td>
                                    <td style={{ padding: '0.75rem 1rem', fontWeight: '800', fontSize: '0.82rem', color: remaining > 0 ? '#f87171' : '#4ade80' }}>Rs {remaining.toLocaleString()}</td>
                                    <td style={{ padding: '0.75rem 1rem', fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)' }}>{loan.due_date}</td>
                                    <td style={{ padding: '0.75rem 1rem' }}><StatusBadge status={loan.status} /></td>
                                    <td style={{ padding: '0.75rem 1rem' }}>
                                        <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'center' }}>
                                            <button onClick={() => handleViewDetail(loan)} style={{ background: 'rgba(96,165,250,0.1)', border: '1px solid rgba(96,165,250,0.2)', borderRadius: '8px', color: '#60a5fa', cursor: 'pointer', padding: '0.35rem', display: 'flex' }}><Eye size={14} /></button>
                                            {loan.status !== 'Settled' && (
                                                <button onClick={() => { setSelectedLoan(loan); setShowInstallmentModal(true); }} style={{ background: 'rgba(74,222,128,0.1)', border: '1px solid rgba(74,222,128,0.2)', borderRadius: '8px', color: '#4ade80', cursor: 'pointer', padding: '0.35rem', display: 'flex' }}><Plus size={14} /></button>
                                            )}
                                            <button onClick={() => handleDeleteLoan(loan.id)} style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.2)', borderRadius: '8px', color: '#f87171', cursor: 'pointer', padding: '0.35rem', display: 'flex' }}><Trash2 size={14} /></button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* ── Mobile Expense Cards ── */}
            <div className="mobile-only">
                {loading ? (
                    <div style={{ textAlign: 'center', padding: '3rem', color: 'rgba(255,255,255,0.3)', fontSize: '0.82rem' }}>Loading loans...</div>
                ) : currentList.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.875rem' }}>
                        <div style={{ width: '54px', height: '54px', borderRadius: '15px', background: tColors.light, border: `1px dashed ${tColors.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Landmark size={22} color={tColors.text} opacity={0.5} />
                        </div>
                        <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.82rem', fontWeight: '600', margin: 0 }}>No {activeTab} loans found.</p>
                        <button onClick={() => { setFormData(EMPTY_FORM); setShowAddModal(true); }} style={{ padding: '0.5rem 1.25rem', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #bef264, #a3e635)', color: '#1a1a1a', fontWeight: '800', fontSize: '0.75rem', cursor: 'pointer' }}>+ Add First Loan</button>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                        {currentList.map(loan => {
                            const remaining = loan.total_amount - loan.paid_amount;
                            const stCol = getStatus(loan.status).color;
                            return (
                                <div key={loan.id} style={{ background: 'linear-gradient(145deg, rgba(255,255,255,0.03), rgba(255,255,255,0.01))', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '18px', display: 'flex', overflow: 'hidden' }}>
                                    {/* Left Accent Bar */}
                                    <div style={{ width: '4px', background: stCol }} />

                                    <div style={{ padding: '1rem', flex: 1 }}>
                                        {/* Header */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.8rem' }}>
                                            <div style={{ fontWeight: '800', fontSize: '1.05rem', color: '#fff', letterSpacing: '-0.02em' }}>{loan.party_name}</div>
                                            <div style={{ fontSize: '0.68rem', fontWeight: '800', color: stCol, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{loan.status}</div>
                                        </div>

                                        {/* 3 Col Stats */}
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', marginBottom: '1rem' }}>
                                            <div>
                                                <div style={{ fontSize: '0.55rem', fontWeight: '800', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.2rem' }}>Total</div>
                                                <div style={{ fontSize: '0.85rem', fontWeight: '800', color: '#fff' }}>Rs {loan.total_amount.toLocaleString()}</div>
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '0.55rem', fontWeight: '800', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.2rem' }}>Paid</div>
                                                <div style={{ fontSize: '0.85rem', fontWeight: '800', color: '#4ade80' }}>Rs {loan.paid_amount.toLocaleString()}</div>
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '0.55rem', fontWeight: '800', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.2rem' }}>Balance</div>
                                                <div style={{ fontSize: '0.85rem', fontWeight: '800', color: remaining > 0 ? '#f87171' : '#4ade80' }}>Rs {remaining.toLocaleString()}</div>
                                            </div>
                                        </div>

                                        {/* Footer / Actions */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '0.75rem' }}>
                                            <div style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.4)', fontWeight: '600' }}>Due: {loan.due_date}</div>
                                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                                <button onClick={() => handleViewDetail(loan)} style={{ background: 'none', border: 'none', color: '#60a5fa', display: 'flex', padding: 0 }}><Eye size={18} /></button>
                                                {loan.status !== 'Settled' && (
                                                    <button onClick={() => { setSelectedLoan(loan); setShowInstallmentModal(true); }} style={{ background: 'none', border: 'none', color: '#4ade80', display: 'flex', padding: 0 }}><Plus size={18} /></button>
                                                )}
                                                <button onClick={() => handleDeleteLoan(loan.id)} style={{ background: 'none', border: 'none', color: '#f87171', display: 'flex', padding: 0 }}><Trash2 size={18} strokeWidth={1.5} /></button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* ── Add Loan Modal (Bottom Sheet) ── */}
            {showAddModal && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(12px)', zIndex: 10000, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} onClick={e => e.target === e.currentTarget && setShowAddModal(false)}>
                    <div style={{ width: '100%', maxWidth: '520px', background: 'linear-gradient(145deg, #1a1a1a, #101010)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '24px 24px 0 0', overflow: 'hidden', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
                        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.05)', background: `linear-gradient(90deg, ${tColors.light}, transparent)`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                <div style={{ width: '30px', height: '30px', borderRadius: '9px', background: tColors.gradient, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Landmark size={15} color="#fff" /></div>
                                <h2 style={{ margin: 0, fontSize: '0.95rem', fontWeight: '900', color: '#fff' }}>{activeTab === 'borrowed' ? 'Record Borrowed Money' : 'Give Loan'}</h2>
                            </div>
                            <button onClick={() => setShowAddModal(false)} style={{ background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: '8px', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', padding: '0.35rem', display: 'flex' }}><X size={18} /></button>
                        </div>
                        <div style={{ padding: '1.25rem', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div><FL required>Person / Entity Name</FL><input name="party_name" style={inputSt} placeholder="e.g. Ali Raza" value={formData.party_name} onChange={handleInputChange} /></div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                <div><FL required>Total Amount</FL><input type="number" name="total_amount" style={inputSt} placeholder="0" value={formData.total_amount} onChange={handleInputChange} /></div>
                                <div><FL>Amount Already Paid</FL><input type="number" name="paid_amount" style={inputSt} placeholder="0" value={formData.paid_amount} onChange={handleInputChange} /></div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                <div><FL>Due Date</FL><input type="date" name="due_date" style={inputSt} value={formData.due_date} onChange={handleInputChange} /></div>
                                <div>
                                    <FL>Status</FL>
                                    <select name="status" style={{ ...inputSt, appearance: 'auto' }} value={formData.status} onChange={handleInputChange}>
                                        <option value="Active">Active</option>
                                        <option value="Overdue">Overdue</option>
                                        <option value="Settled">Settled</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                        <div style={{ padding: '1rem 1.25rem', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', flexShrink: 0 }}>
                            <button onClick={() => setShowAddModal(false)} style={{ padding: '0.75rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.6)', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer' }}>Cancel</button>
                            <button onClick={handleAddLoan} disabled={saving} style={{ padding: '0.75rem', borderRadius: '12px', border: 'none', background: tColors.gradient, color: activeTab === 'borrowed' ? '#000' : '#fff', fontWeight: '800', fontSize: '0.82rem', cursor: saving ? 'not-allowed' : 'pointer', boxShadow: `0 4px 14px ${tColors.shadow}`, opacity: saving ? 0.7 : 1 }}>
                                {saving ? 'Saving...' : 'Save Record'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── View Detail Modal (Bottom Sheet) ── */}
            {showDetailModal && selectedLoan && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(12px)', zIndex: 10000, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} onClick={e => e.target === e.currentTarget && setShowDetailModal(false)}>
                    <div style={{ width: '100%', maxWidth: '520px', background: 'linear-gradient(145deg, #121826, #0d111a)', border: '1px solid rgba(96,165,250,0.15)', borderRadius: '24px 24px 0 0', overflow: 'hidden', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
                        <div style={{ padding: '1.25rem', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: 'linear-gradient(135deg, #3b82f6, #2563eb)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(59,130,246,0.3)' }}><FileText size={16} color="#fff" /></div>
                                <div>
                                    <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: '900', color: '#fff' }}>{selectedLoan.party_name}</h2>
                                    <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Loan Details</div>
                                </div>
                            </div>
                            <button onClick={() => setShowDetailModal(false)} style={{ background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: '8px', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', padding: '0.4rem', display: 'flex' }}><X size={18} /></button>
                        </div>

                        <div style={{ padding: '1.25rem', overflowY: 'auto' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', marginBottom: '1.5rem', background: 'rgba(0,0,0,0.4)', borderRadius: '16px', padding: '1rem', border: '1px solid rgba(255,255,255,0.03)' }}>
                                <div><div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.3)', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total</div><div style={{ fontSize: '0.9rem', fontWeight: '800', color: '#fff' }}>Rs {selectedLoan.total_amount?.toLocaleString()}</div></div>
                                <div><div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.3)', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Paid</div><div style={{ fontSize: '0.9rem', fontWeight: '800', color: '#4ade80' }}>Rs {selectedLoan.paid_amount?.toLocaleString()}</div></div>
                                <div><div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.3)', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Remaining</div><div style={{ fontSize: '0.9rem', fontWeight: '800', color: '#f87171' }}>Rs {((selectedLoan.total_amount || 0) - (selectedLoan.paid_amount || 0)).toLocaleString()}</div></div>
                            </div>

                            <FL>Transaction Summary</FL>
                            <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.04)', overflow: 'hidden' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                                    <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)' }}>{selectedLoan.due_date} · {selectedLoan.type}</span>
                                    <span style={{ fontSize: '0.75rem', fontWeight: '700', color: '#fff' }}>Rs {selectedLoan.total_amount?.toLocaleString()}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 1rem', background: 'rgba(74,222,128,0.03)' }}>
                                    <span style={{ fontSize: '0.75rem', color: '#4ade80' }}>Total Paid</span>
                                    <span style={{ fontSize: '0.75rem', fontWeight: '700', color: '#4ade80' }}>Rs {selectedLoan.paid_amount?.toLocaleString()}</span>
                                </div>
                            </div>
                        </div>

                        <div style={{ padding: '1rem 1.25rem', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'grid', gridTemplateColumns: selectedLoan.status !== 'Settled' ? '1fr 1fr' : '1fr', gap: '0.6rem' }}>
                            <button onClick={handleGeneratePDF} style={{ padding: '0.75rem', borderRadius: '12px', border: '1px solid rgba(96,165,250,0.3)', background: 'rgba(96,165,250,0.08)', color: '#60a5fa', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}>
                                <FileText size={15} /> Save PDF
                            </button>
                            {selectedLoan.status !== 'Settled' && (
                                <button onClick={() => { setShowDetailModal(false); setShowInstallmentModal(true); }} style={{ padding: '0.75rem', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #4ade80, #22c55e)', color: '#000', fontWeight: '800', fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', boxShadow: '0 4px 12px rgba(74,222,128,0.3)' }}>
                                    <Plus size={16} strokeWidth={3} /> Installment
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ── Add Installment Modal (Bottom Sheet) ── */}
            {showInstallmentModal && selectedLoan && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(12px)', zIndex: 10001, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} onClick={e => e.target === e.currentTarget && setShowInstallmentModal(false)}>
                    <div style={{ width: '100%', maxWidth: '440px', background: 'linear-gradient(145deg, #101c14, #0a110d)', border: '1px solid rgba(74,222,128,0.15)', borderRadius: '24px 24px 0 0', overflow: 'hidden' }}>
                        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'linear-gradient(135deg, #4ade80, #22c55e)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(74,222,128,0.3)' }}><Plus size={16} color="#000" strokeWidth={3} /></div>
                                <h2 style={{ margin: 0, fontSize: '0.95rem', fontWeight: '800', color: '#fff' }}>Add Installment</h2>
                            </div>
                            <button onClick={() => setShowInstallmentModal(false)} style={{ background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: '8px', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', padding: '0.3rem', display: 'flex' }}><X size={16} /></button>
                        </div>
                        <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)', margin: 0, fontWeight: '600', marginBottom: '0.5rem' }}>Recording payment for <strong style={{ color: '#fff' }}>{selectedLoan.party_name}</strong>. Remaining: <strong style={{ color: '#f87171' }}>Rs {(selectedLoan.total_amount - selectedLoan.paid_amount).toLocaleString()}</strong></p>
                            <div><FL required>Installment Amount (Rs)</FL><input type="number" style={{ ...inputSt, fontSize: '1rem', fontWeight: '800', color: '#4ade80' }} placeholder="0" value={installmentAmount} onChange={e => setInstallmentAmount(e.target.value)} autoFocus /></div>
                        </div>
                        <div style={{ padding: '0 1.25rem 1.25rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                            <button onClick={() => setShowInstallmentModal(false)} style={{ padding: '0.75rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.6)', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer' }}>Cancel</button>
                            <button onClick={handleAddInstallment} disabled={saving} style={{ padding: '0.75rem', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #4ade80, #22c55e)', color: '#000', fontWeight: '800', fontSize: '0.82rem', cursor: saving ? 'not-allowed' : 'pointer', boxShadow: '0 4px 12px rgba(74,222,128,0.25)', opacity: saving ? 0.7 : 1 }}>
                                {saving ? 'Saving...' : 'Confirm'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Loans;
