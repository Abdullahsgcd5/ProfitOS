import React, { useState, useEffect, useMemo } from 'react';
import { Banknote, Calculator, CheckCircle, Download, Edit, Clock, Calendar, X, AlertTriangle } from 'lucide-react';
import { hrService } from '../services/hrService';
import { pdfService } from '../services/pdfService';
import { useAuth } from '../AuthContext';
import { useSettings } from '../SettingsContext';

/* ── Helpers ── */
const STATUS_STYLE = {
    Paid: { color: '#4ade80', bg: 'rgba(74,222,128,0.1)', border: 'rgba(74,222,128,0.2)' },
    Pending: { color: '#fbbf24', bg: 'rgba(251,191,36,0.1)', border: 'rgba(251,191,36,0.2)' },
};
const getStatus = (s) => STATUS_STYLE[s] || STATUS_STYLE.Pending;

const StatusBadge = ({ status = 'Pending', size = 'md' }) => {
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

const Payroll = () => {
    const { businessId } = useAuth();
    const { settings } = useSettings();
    const [payroll, setPayroll] = useState([]);
    const [loading, setLoading] = useState(true);
    const [monthYear, setMonthYear] = useState(() => {
        const d = new Date();
        return `${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
    });
    const [generating, setGenerating] = useState(false);
    const [editingRecord, setEditingRecord] = useState(null);
    const [saving, setSaving] = useState(false);

    const fetchPayroll = async () => {
        if (!businessId) return;
        setLoading(true);
        try {
            const data = await hrService.getPayroll(businessId, monthYear);
            setPayroll(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error("Failed to fetch payroll", error);
            setPayroll([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchPayroll(); }, [businessId, monthYear]);

    const handleGenerate = async () => {
        if (!businessId || !monthYear) return;
        if (!window.confirm(`Generate payroll for ${monthYear}? This will create records for all active staff.`)) return;
        setGenerating(true);
        try {
            await hrService.generatePayrollForMonth(businessId, monthYear);
            await fetchPayroll();
        } catch (error) {
            console.error("Failed to generate payroll", error);
            alert("Generation failed: " + (error.message || "Unknown error"));
        } finally {
            setGenerating(false);
        }
    };

    const handleDownloadPaySlip = (record) => {
        pdfService.generatePaySlip(record, { businessName: settings?.business_name, pdfFooterMessage: settings?.pdf_footer });
    };

    const handleUpdateStatus = async (id, status) => {
        try {
            await hrService.updatePayrollRecord(id, { payment_status: status, paid_at: status === 'Paid' ? new Date().toISOString() : null });
            setPayroll(payroll.map(p => p.id === id ? { ...p, payment_status: status } : p));
        } catch (error) {
            console.error("Update failed", error);
        }
    };

    const handleSaveEdit = async () => {
        if (!editingRecord) return;
        setSaving(true);
        try {
            const updated = { base_salary: Number(editingRecord.base_salary) || 0, bonus: Number(editingRecord.bonus) || 0, deductions: Number(editingRecord.deductions) || 0 };
            await hrService.updatePayrollRecord(editingRecord.id, updated);
            setPayroll(payroll.map(p => p.id === editingRecord.id ? { ...p, ...updated } : p));
            setEditingRecord(null);
        } catch (error) {
            console.error("Save edit failed", error);
        } finally {
            setSaving(false);
        }
    };

    const totals = useMemo(() => {
        const items = Array.isArray(payroll) ? payroll : [];
        return items.reduce((acc, p) => {
            const net = (Number(p.base_salary) || 0) + (Number(p.bonus) || 0) - (Number(p.deductions) || 0);
            acc.payout += net;
            if (p.payment_status === 'Paid') acc.paidCount++;
            else acc.pendingCount++;
            return acc;
        }, { payout: 0, paidCount: 0, pendingCount: 0 });
    }, [payroll]);

    const safeMonthValue = useMemo(() => {
        const [m, y] = monthYear.split('-');
        return `${y}-${m}`;
    }, [monthYear]);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '3rem' }}>

            {/* ── Premium Header ── */}
            <div style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.07), rgba(52,211,153,0.03))', border: '1px solid rgba(16,185,129,0.12)', borderRadius: '20px', padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: 'linear-gradient(135deg, #10b981, #059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(16,185,129,0.3)' }}>
                        <Banknote size={20} color="#fff" strokeWidth={2.5} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '1.15rem', fontWeight: '900', margin: 0, color: '#fff', letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            Payroll Admin
                        </h1>
                        <p style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', margin: 0, fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{payroll.length} Employees</p>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '0.35rem 0.75rem', cursor: 'pointer', position: 'relative', overflow: 'hidden' }}>
                        <Calendar size={15} color="#10b981" style={{ position: 'relative', zIndex: 1 }} />
                        <span style={{ fontSize: '0.78rem', color: '#fff', fontWeight: '700', paddingRight: '0.5rem', position: 'relative', zIndex: 1 }}>
                            {monthYear}
                        </span>
                        <input
                            type="month"
                            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer', zIndex: 10 }}
                            value={safeMonthValue}
                            onChange={(e) => {
                                const val = e.target.value;
                                if (!val) return;
                                const [y, m] = val.split('-');
                                setMonthYear(`${m}-${y}`);
                            }}
                        />
                    </label>
                    <button onClick={handleGenerate} disabled={generating || loading} style={{ padding: '0.55rem 1rem', borderRadius: '12px', border: 'none', cursor: (generating || loading) ? 'not-allowed' : 'pointer', background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', fontWeight: '800', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.4rem', boxShadow: '0 4px 14px rgba(16,185,129,0.3)', opacity: (generating || loading) ? 0.7 : 1 }}>
                        <Calculator size={15} strokeWidth={2.5} /> {generating ? 'Generating...' : 'Run Payroll'}
                    </button>
                </div>
            </div>

            {/* ── KPI Strip ── */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.55rem' }}>
                <div style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.15)', borderRadius: '14px', padding: '0.75rem', position: 'relative', overflow: 'hidden' }}>
                    <div style={{ position: 'absolute', top: '-10px', right: '-10px', opacity: 0.1 }}><Banknote size={60} color="#10b981" /></div>
                    <div style={{ fontSize: '0.55rem', fontWeight: '800', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.3rem' }}>Monthly Payout</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: '900', color: '#10b981', letterSpacing: '-0.02em', position: 'relative', zIndex: 1 }}>Rs {totals.payout.toLocaleString()}</div>
                </div>
                <div style={{ background: 'rgba(74,222,128,0.08)', border: '1px solid rgba(74,222,128,0.15)', borderRadius: '14px', padding: '0.75rem', position: 'relative', overflow: 'hidden' }}>
                    <div style={{ position: 'absolute', top: '-10px', right: '-10px', opacity: 0.1 }}><CheckCircle size={60} color="#4ade80" /></div>
                    <div style={{ fontSize: '0.55rem', fontWeight: '800', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.3rem' }}>Paid Salaries</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: '900', color: '#4ade80', letterSpacing: '-0.02em', position: 'relative', zIndex: 1 }}>{totals.paidCount} / {payroll.length}</div>
                </div>
                <div style={{ background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.15)', borderRadius: '14px', padding: '0.75rem', position: 'relative', overflow: 'hidden' }}>
                    <div style={{ position: 'absolute', top: '-10px', right: '-10px', opacity: 0.1 }}><Clock size={60} color="#fbbf24" /></div>
                    <div style={{ fontSize: '0.55rem', fontWeight: '800', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '0.3rem' }}>Pending</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: '900', color: '#fbbf24', letterSpacing: '-0.02em', position: 'relative', zIndex: 1 }}>{totals.pendingCount}</div>
                </div>
            </div>

            {/* ── Sub Header ── */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: '800', color: '#fff', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    Staff Salaries
                    <span style={{ fontSize: '0.65rem', fontWeight: '700', padding: '0.15rem 0.5rem', background: 'rgba(255,255,255,0.1)', borderRadius: '8px', color: 'rgba(255,255,255,0.6)' }}>{monthYear}</span>
                </h3>
            </div>

            {/* ── Desktop Table ── */}
            <div className="card desktop-only" style={{ padding: 0, overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                            {['Staff Member', 'Base Salary', 'Bonus', 'Deductions', 'Net Salary', 'Status', 'Actions'].map(h => (
                                <th key={h} style={{ padding: '0.75rem 1rem', fontSize: '0.65rem', fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan="7" style={{ padding: '3rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>Loading payroll...</td></tr>
                        ) : payroll.length === 0 ? (
                            <tr><td colSpan="7" style={{ padding: '3rem', textAlign: 'center', color: 'rgba(255,255,255,0.3)' }}>No records found. Click 'Run Payroll' to generate.</td></tr>
                        ) : payroll.map(p => {
                            const netSalary = (Number(p.base_salary) || 0) + (Number(p.bonus) || 0) - (Number(p.deductions) || 0);
                            return (
                                <tr key={p.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                                    <td style={{ padding: '0.75rem 1rem' }}>
                                        <div style={{ fontWeight: '800', fontSize: '0.82rem', color: '#fff' }}>{p.users?.full_name || 'Unknown User'}</div>
                                        <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)' }}>{p.users?.email || 'No email'}</div>
                                    </td>
                                    <td style={{ padding: '0.75rem 1rem', fontWeight: '700', fontSize: '0.82rem' }}>Rs {(p.base_salary || 0).toLocaleString()}</td>
                                    <td style={{ padding: '0.75rem 1rem', fontWeight: '700', fontSize: '0.82rem', color: '#4ade80' }}>+ Rs {(p.bonus || 0).toLocaleString()}</td>
                                    <td style={{ padding: '0.75rem 1rem', fontWeight: '700', fontSize: '0.82rem', color: '#f87171' }}>- Rs {(p.deductions || 0).toLocaleString()}</td>
                                    <td style={{ padding: '0.75rem 1rem', fontWeight: '800', fontSize: '0.82rem', color: '#10b981' }}>Rs {netSalary.toLocaleString()}</td>
                                    <td style={{ padding: '0.75rem 1rem' }}><StatusBadge status={p.payment_status} /></td>
                                    <td style={{ padding: '0.75rem 1rem' }}>
                                        <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'center' }}>
                                            <button onClick={() => setEditingRecord(p)} style={{ background: 'rgba(96,165,250,0.1)', border: '1px solid rgba(96,165,250,0.2)', borderRadius: '8px', color: '#60a5fa', cursor: 'pointer', padding: '0.35rem', display: 'flex' }}><Edit size={14} /></button>
                                            <button onClick={() => handleDownloadPaySlip(p)} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: 'rgba(255,255,255,0.7)', cursor: 'pointer', padding: '0.35rem', display: 'flex' }}><Download size={14} /></button>
                                            <button
                                                onClick={() => handleUpdateStatus(p.id, p.payment_status === 'Paid' ? 'Pending' : 'Paid')}
                                                style={{
                                                    background: p.payment_status === 'Paid' ? 'rgba(255,255,255,0.05)' : 'linear-gradient(135deg, #10b981, #059669)',
                                                    border: p.payment_status === 'Paid' ? '1px solid rgba(255,255,255,0.1)' : 'none',
                                                    color: p.payment_status === 'Paid' ? 'rgba(255,255,255,0.5)' : '#fff',
                                                    borderRadius: '8px', padding: '0.35rem 0.6rem', fontSize: '0.68rem', fontWeight: '800', cursor: 'pointer'
                                                }}
                                            >
                                                {p.payment_status === 'Paid' ? 'Revert' : 'Mark Paid'}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* ── Mobile Payroll Cards ── */}
            <div className="mobile-only">
                {loading ? (
                    <div style={{ textAlign: 'center', padding: '3rem', color: 'rgba(255,255,255,0.3)', fontSize: '0.82rem' }}>Loading payroll...</div>
                ) : payroll.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.875rem' }}>
                        <div style={{ width: '54px', height: '54px', borderRadius: '15px', background: 'rgba(16,185,129,0.06)', border: '1px dashed rgba(16,185,129,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Banknote size={22} color="rgba(16,185,129,0.3)" /></div>
                        <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.82rem', fontWeight: '600', margin: 0 }}>No records found.</p>
                        <button onClick={handleGenerate} disabled={generating} style={{ padding: '0.5rem 1.25rem', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', fontWeight: '700', fontSize: '0.75rem', cursor: 'pointer' }}>{generating ? 'Generating...' : 'Run Payroll'}</button>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                        {payroll.map(p => {
                            const netSalary = (Number(p.base_salary) || 0) + (Number(p.bonus) || 0) - (Number(p.deductions) || 0);
                            const stCol = getStatus(p.payment_status).color;
                            return (
                                <div key={p.id} style={{ background: 'linear-gradient(145deg, rgba(255,255,255,0.03), rgba(255,255,255,0.01))', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '18px', display: 'flex', overflow: 'hidden' }}>
                                    <div style={{ width: '4px', background: stCol }} />
                                    <div style={{ padding: '1rem', flex: 1 }}>
                                        {/* Header */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.6rem' }}>
                                            <div>
                                                <div style={{ fontWeight: '800', fontSize: '1rem', color: '#fff' }}>{p.users?.full_name || 'Unknown User'}</div>
                                                <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)' }}>{p.users?.email || 'No email'}</div>
                                            </div>
                                            <div style={{ textAlign: 'right' }}>
                                                <StatusBadge status={p.payment_status} size="sm" />
                                            </div>
                                        </div>

                                        {/* Net Salary Strip */}
                                        <div style={{ background: 'rgba(0,0,0,0.2)', borderRadius: '12px', padding: '0.6rem 0.8rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem', border: '1px solid rgba(255,255,255,0.03)' }}>
                                            <span style={{ fontSize: '0.68rem', fontWeight: '800', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Net Salary</span>
                                            <span style={{ fontSize: '1.05rem', fontWeight: '900', color: '#10b981' }}>Rs {netSalary.toLocaleString()}</span>
                                        </div>

                                        {/* Breakdown Grid */}
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.4rem', marginBottom: '1rem' }}>
                                            <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: '8px', padding: '0.4rem 0.5rem', textAlign: 'center' }}>
                                                <div style={{ fontSize: '0.55rem', fontWeight: '800', color: 'rgba(255,255,255,0.3)', textTransform: 'uppercase', marginBottom: '0.1rem' }}>Base</div>
                                                <div style={{ fontSize: '0.75rem', fontWeight: '700', color: '#fff' }}>{p.base_salary}</div>
                                            </div>
                                            <div style={{ background: 'rgba(74,222,128,0.05)', borderRadius: '8px', padding: '0.4rem 0.5rem', textAlign: 'center' }}>
                                                <div style={{ fontSize: '0.55rem', fontWeight: '800', color: 'rgba(74,222,128,0.4)', textTransform: 'uppercase', marginBottom: '0.1rem' }}>Bonus</div>
                                                <div style={{ fontSize: '0.75rem', fontWeight: '700', color: '#4ade80' }}>+{p.bonus || 0}</div>
                                            </div>
                                            <div style={{ background: 'rgba(248,113,113,0.05)', borderRadius: '8px', padding: '0.4rem 0.5rem', textAlign: 'center' }}>
                                                <div style={{ fontSize: '0.55rem', fontWeight: '800', color: 'rgba(248,113,113,0.4)', textTransform: 'uppercase', marginBottom: '0.1rem' }}>Ded.</div>
                                                <div style={{ fontSize: '0.75rem', fontWeight: '700', color: '#f87171' }}>-{p.deductions || 0}</div>
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        <div style={{ display: 'flex', gap: '0.4rem', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '0.75rem' }}>
                                            <button onClick={() => setEditingRecord(p)} style={{ flex: 1, padding: '0.55rem 0', borderRadius: '10px', border: '1px solid rgba(96,165,250,0.2)', background: 'rgba(96,165,250,0.08)', color: '#60a5fa', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem' }}><Edit size={13} /> Edit</button>
                                            <button onClick={() => handleDownloadPaySlip(p)} style={{ flex: 1, padding: '0.55rem 0', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.7)', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem' }}><Download size={13} /> Slip</button>
                                            <button
                                                onClick={() => handleUpdateStatus(p.id, p.payment_status === 'Paid' ? 'Pending' : 'Paid')}
                                                style={{
                                                    flex: 1.5,
                                                    background: p.payment_status === 'Paid' ? 'rgba(255,255,255,0.05)' : 'linear-gradient(135deg, #10b981, #059669)',
                                                    border: p.payment_status === 'Paid' ? '1px solid rgba(255,255,255,0.1)' : 'none',
                                                    color: p.payment_status === 'Paid' ? 'rgba(255,255,255,0.5)' : '#fff',
                                                    borderRadius: '10px', fontSize: '0.72rem', fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem',
                                                    boxShadow: p.payment_status === 'Pending' ? '0 4px 12px rgba(16,185,129,0.3)' : 'none'
                                                }}
                                            >
                                                {p.payment_status === 'Paid' ? <><X size={13} /> Revert</> : <><CheckCircle size={13} /> Pay</>}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* ── Edit Salary Bottom Sheet ── */}
            {editingRecord && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(12px)', zIndex: 10000, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} onClick={e => e.target === e.currentTarget && setEditingRecord(null)}>
                    <div style={{ width: '100%', maxWidth: '440px', background: 'linear-gradient(145deg, #101c14, #0a110d)', border: '1px solid rgba(16,185,129,0.15)', borderRadius: '24px 24px 0 0', overflow: 'hidden' }}>
                        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'linear-gradient(135deg, #10b981, #059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(16,185,129,0.3)' }}><Edit size={14} color="#fff" strokeWidth={2.5} /></div>
                                <div>
                                    <h2 style={{ margin: 0, fontSize: '0.9rem', fontWeight: '900', color: '#fff' }}>Edit Adjustments</h2>
                                    <div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.4)', fontWeight: '600' }}>{editingRecord.users?.full_name}</div>
                                </div>
                            </div>
                            <button onClick={() => setEditingRecord(null)} style={{ background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: '8px', color: 'rgba(255,255,255,0.4)', cursor: 'pointer', padding: '0.3rem', display: 'flex' }}><X size={16} /></button>
                        </div>
                        <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div><FL required>Base Salary (Rs)</FL><input type="number" style={inputSt} value={editingRecord.base_salary} onChange={e => setEditingRecord({ ...editingRecord, base_salary: e.target.value })} /></div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                <div><FL>Bonus (+Rs)</FL><input type="number" style={{ ...inputSt, color: '#4ade80' }} placeholder="0" value={editingRecord.bonus} onChange={e => setEditingRecord({ ...editingRecord, bonus: e.target.value })} /></div>
                                <div><FL>Deductions (-Rs)</FL><input type="number" style={{ ...inputSt, color: '#f87171' }} placeholder="0" value={editingRecord.deductions} onChange={e => setEditingRecord({ ...editingRecord, deductions: e.target.value })} /></div>
                            </div>
                            <div style={{ background: 'rgba(0,0,0,0.3)', padding: '0.75rem', borderRadius: '12px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.05)', marginTop: '0.5rem' }}>
                                <div style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.4)', fontWeight: '800', textTransform: 'uppercase' }}>New Net Salary</div>
                                <div style={{ fontSize: '1.1rem', fontWeight: '900', color: '#10b981' }}>Rs {((Number(editingRecord.base_salary) || 0) + (Number(editingRecord.bonus) || 0) - (Number(editingRecord.deductions) || 0)).toLocaleString()}</div>
                            </div>
                        </div>
                        <div style={{ padding: '0 1.25rem 1.25rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
                            <button onClick={() => setEditingRecord(null)} style={{ padding: '0.75rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.6)', fontWeight: '700', fontSize: '0.82rem', cursor: 'pointer' }}>Cancel</button>
                            <button onClick={handleSaveEdit} disabled={saving} style={{ padding: '0.75rem', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', fontWeight: '800', fontSize: '0.82rem', cursor: saving ? 'not-allowed' : 'pointer', boxShadow: '0 4px 12px rgba(16,185,129,0.3)', opacity: saving ? 0.7 : 1 }}>
                                {saving ? 'Saving...' : 'Apply Details'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Payroll;
