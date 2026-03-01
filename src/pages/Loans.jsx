import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Eye, CheckCircle, FileText, X, Trash2 } from 'lucide-react';
import { loanService } from '../services/loanService';
import { useAuth } from '../AuthContext';

const Loans = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('borrowed'); // 'borrowed' or 'given'
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showAddModal, setShowAddModal] = useState(false);
    const [showInstallmentModal, setShowInstallmentModal] = useState(false);
    const [installmentAmount, setInstallmentAmount] = useState('');
    const [selectedLoan, setSelectedLoan] = useState(null);
    const [loans, setLoans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Form State
    const [formData, setFormData] = useState({
        party_name: '',
        total_amount: '',
        paid_amount: '0',
        due_date: new Date().toISOString().split('T')[0],
        type: 'Borrowed',
        status: 'Active'
    });

    const { businessId } = useAuth();

    useEffect(() => {
        if (businessId) {
            fetchLoans();
        }
    }, [businessId]);

    const fetchLoans = async () => {
        try {
            const data = await loanService.getLoans(businessId);
            setLoans(data);
        } catch (error) {
            console.error("Failed to fetch loans", error);
        } finally {
            setLoading(false);
        }
    };

    const currentList = loans._filter ? loans : loans.filter(loan =>
        activeTab === 'borrowed' ? loan.type === 'Borrowed' : loan.type === 'Given'
    );

    const handleViewDetail = (loan) => {
        setSelectedLoan(loan);
        setShowDetailModal(true);
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleAddLoan = async () => {
        if (!formData.party_name || !formData.total_amount) {
            return alert("Please fill in the Party Name and Total Amount.");
        }

        setSaving(true);
        try {
            const loanData = {
                ...formData,
                type: activeTab === 'borrowed' ? 'Borrowed' : 'Given',
                total_amount: Number(formData.total_amount),
                paid_amount: Number(formData.paid_amount)
            };
            const newLoan = await loanService.addLoan(loanData, businessId);
            setLoans([newLoan, ...loans]);
            setShowAddModal(false);
            setFormData({
                party_name: '',
                total_amount: '',
                paid_amount: '0',
                due_date: new Date().toISOString().split('T')[0],
                type: 'Borrowed',
                status: 'Active'
            });
        } catch (error) {
            console.error("Failed to add loan", error);
            alert("Failed to save loan.");
        } finally {
            setSaving(false);
        }
    };

    const handleGeneratePDF = () => {
        const invoiceData = {
            id: `LOAN-${selectedLoan.id.substring(0, 6).toUpperCase()}`,
            customerName: selectedLoan.party_name,
            date: new Date().toISOString().split('T')[0],
            paymentMethod: selectedLoan.type,
            items: [
                {
                    name: `Loan: ${selectedLoan.type}`,
                    qty: 1,
                    price: selectedLoan.total_amount,
                    discount: 0
                }
            ],
            subtotal: selectedLoan.total_amount,
            discount: 0,
            tax: 0,
            grandTotal: selectedLoan.total_amount,
            paidAmount: selectedLoan.paid_amount
        };
        navigate('/pdf-reports', { state: { invoiceData } });
    };

    const handleAddInstallment = async () => {
        if (!installmentAmount || isNaN(installmentAmount) || Number(installmentAmount) <= 0) {
            return alert('Please enter a valid installment amount.');
        }

        setSaving(true);
        try {
            const newPaid = Number(selectedLoan.paid_amount) + Number(installmentAmount);
            const remaining = Number(selectedLoan.total_amount) - newPaid;
            const newStatus = remaining <= 0 ? 'Settled' : 'Active';

            const updatedLoan = await loanService.updateLoan(selectedLoan.id, {
                paid_amount: newPaid,
                status: newStatus
            });

            setLoans(loans.map(l => l.id === updatedLoan.id ? updatedLoan : l));
            setSelectedLoan(updatedLoan);
            setShowInstallmentModal(false);
            setInstallmentAmount('');
        } catch (error) {
            console.error('Failed to add installment', error);
            alert('Failed to save installment.');
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteLoan = async (id) => {
        if (!window.confirm("Are you sure you want to delete this loan record? This action cannot be undone.")) return;

        try {
            await loanService.deleteLoan(id);
            setLoans(loans.filter(l => l.id !== id));
        } catch (error) {
            console.error("Failed to delete loan", error);
            alert("Failed to delete loan.");
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '2rem' }}>

            {/* Header & Tabs */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Loan Management</h1>

                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', backgroundColor: 'var(--color-bg)', padding: '0.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
                        <button
                            style={{
                                padding: '0.5rem 1rem',
                                borderRadius: 'var(--radius-sm)',
                                border: 'none',
                                backgroundColor: activeTab === 'borrowed' ? 'var(--color-surface)' : 'transparent',
                                color: activeTab === 'borrowed' ? 'var(--color-primary)' : 'var(--color-text-muted)',
                                fontWeight: activeTab === 'borrowed' ? '600' : '500',
                                boxShadow: activeTab === 'borrowed' ? 'var(--shadow-sm)' : 'none',
                                transition: 'var(--transition)'
                            }}
                            onClick={() => setActiveTab('borrowed')}
                        >
                            Borrowed
                        </button>
                        <button
                            style={{
                                padding: '0.5rem 1rem',
                                borderRadius: 'var(--radius-sm)',
                                border: 'none',
                                backgroundColor: activeTab === 'given' ? 'var(--color-surface)' : 'transparent',
                                color: activeTab === 'given' ? 'var(--color-primary)' : 'var(--color-text-muted)',
                                fontWeight: activeTab === 'given' ? '600' : '500',
                                boxShadow: activeTab === 'given' ? 'var(--shadow-sm)' : 'none',
                                transition: 'var(--transition)'
                            }}
                            onClick={() => setActiveTab('given')}
                        >
                            Given
                        </button>
                    </div>

                    <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
                        <Plus size={18} /> {activeTab === 'borrowed' ? 'Record Borrowed' : 'Give Loan'}
                    </button>
                </div>
            </div>

            {/* Main Table */}
            <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ backgroundColor: 'var(--color-bg)', borderBottom: '1px solid var(--color-border)' }}>
                            <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Person / Entity</th>
                            <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Total Amount</th>
                            <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Paid / Received</th>
                            <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Remaining</th>
                            <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Due Date</th>
                            <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Status</th>
                            <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem', textAlign: 'center' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="7" style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                                    Loading loans from database...
                                </td>
                            </tr>
                        ) : currentList.length === 0 ? (
                            <tr>
                                <td colSpan="7" style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                                    No {activeTab} loans found.
                                </td>
                            </tr>
                        ) : currentList.map((loan) => {
                            const remaining = loan.total_amount - loan.paid_amount;
                            return (
                                <tr key={loan.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                                    <td style={{ padding: '1rem', fontWeight: '600' }}>{loan.party_name}</td>
                                    <td style={{ padding: '1rem' }}>Rs {loan.total_amount.toLocaleString()}</td>
                                    <td style={{ padding: '1rem', color: 'var(--color-success)' }}>Rs {loan.paid_amount.toLocaleString()}</td>
                                    <td style={{ padding: '1rem', fontWeight: '600', color: remaining > 0 ? 'var(--color-danger)' : 'var(--color-success)' }}>
                                        Rs {remaining.toLocaleString()}
                                    </td>
                                    <td style={{ padding: '1rem', color: 'var(--color-text-muted)' }}>{loan.due_date}</td>
                                    <td style={{ padding: '1rem' }}>
                                        <span style={{
                                            color: loan.status === 'Settled' ? 'var(--color-success)' : 'var(--color-warning)',
                                            backgroundColor: loan.status === 'Settled' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                                            padding: '0.25rem 0.5rem',
                                            borderRadius: 'var(--radius-full)',
                                            fontSize: '0.75rem',
                                            fontWeight: '600'
                                        }}>
                                            {loan.status}
                                        </span>
                                    </td>
                                    <td style={{ padding: '1rem', display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                                        <button onClick={() => handleViewDetail(loan)} style={{ background: 'none', border: 'none', color: 'var(--color-info)' }} title="View Detail"><Eye size={18} /></button>
                                        {loan.status !== 'Settled' && (
                                            <button onClick={() => { setSelectedLoan(loan); setShowInstallmentModal(true); }} style={{ background: 'none', border: 'none', color: 'var(--color-success)', cursor: 'pointer' }} title="Add Installment">
                                                <Plus size={18} />
                                            </button>
                                        )}
                                        <button onClick={() => handleDeleteLoan(loan.id)} style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer' }} title="Delete Loan">
                                            <Trash2 size={18} />
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Loan Detail Modal */}
            {showDetailModal && selectedLoan && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
                    <div className="card" style={{ width: '100%', maxWidth: '600px', backgroundColor: 'var(--color-surface)', position: 'relative' }}>
                        <button
                            style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'none', border: 'none', color: 'var(--color-text-muted)' }}
                            onClick={() => setShowDetailModal(false)}
                        >
                            <X size={20} />
                        </button>
                        <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <FileText size={20} color="var(--color-primary)" />
                            Loan Details - {selectedLoan.party_name}
                        </h2>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '2rem', padding: '1rem', backgroundColor: 'var(--color-bg)', borderRadius: 'var(--radius-sm)' }}>
                            <div>
                                <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', margin: 0 }}>Total Amount</p>
                                <p style={{ fontWeight: '600', margin: 0 }}>Rs {selectedLoan.total_amount?.toLocaleString()}</p>
                            </div>
                            <div>
                                <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', margin: 0 }}>Paid</p>
                                <p style={{ fontWeight: '600', color: 'var(--color-success)', margin: 0 }}>Rs {selectedLoan.paid_amount?.toLocaleString()}</p>
                            </div>
                            <div>
                                <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', margin: 0 }}>Remaining</p>
                                <p style={{ fontWeight: '600', color: 'var(--color-danger)', margin: 0 }}>Rs {((selectedLoan.total_amount || 0) - (selectedLoan.paid_amount || 0)).toLocaleString()}</p>
                            </div>
                        </div>

                        <h3 style={{ fontSize: '1rem', marginBottom: '1rem' }}>Loan Summary</h3>
                        <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
                                <thead>
                                    <tr style={{ color: 'var(--color-text-muted)', borderBottom: '1px solid var(--color-border)' }}>
                                        <th style={{ padding: '0.5rem', fontWeight: '500' }}>Date</th>
                                        <th style={{ padding: '0.5rem', fontWeight: '500' }}>Type</th>
                                        <th style={{ padding: '0.5rem', fontWeight: '500' }}>Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                                        <td style={{ padding: '0.5rem' }}>{selectedLoan.due_date}</td>
                                        <td style={{ padding: '0.5rem' }}>{selectedLoan.type} Principal</td>
                                        <td style={{ padding: '0.5rem', color: 'var(--color-text)' }}>Rs {selectedLoan.total_amount?.toLocaleString()}</td>
                                    </tr>
                                    <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                                        <td style={{ padding: '0.5rem' }}>-</td>
                                        <td style={{ padding: '0.5rem' }}>Total Paid</td>
                                        <td style={{ padding: '0.5rem', color: 'var(--color-success)' }}>Rs {selectedLoan.paid_amount?.toLocaleString()}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--color-border)' }}>
                            <button className="btn btn-secondary" onClick={handleGeneratePDF}>
                                <FileText size={18} /> Generate PDF
                            </button>
                            {selectedLoan.status !== 'Settled' && (
                                <button className="btn btn-primary" onClick={() => setShowInstallmentModal(true)}>
                                    <Plus size={18} /> Add Installment
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Add Installment Modal */}
            {showInstallmentModal && selectedLoan && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 60, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
                    <div className="card" style={{ width: '100%', maxWidth: '400px', backgroundColor: 'var(--color-surface)', position: 'relative' }}>
                        <button
                            style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer' }}
                            onClick={() => setShowInstallmentModal(false)}
                        >
                            <X size={20} />
                        </button>
                        <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>Add Installment</h2>

                        <div>
                            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Installment Amount</label>
                            <input
                                type="number"
                                className="input"
                                placeholder="0"
                                value={installmentAmount}
                                onChange={(e) => setInstallmentAmount(e.target.value)}
                            />
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
                            <button className="btn btn-secondary" onClick={() => setShowInstallmentModal(false)}>Cancel</button>
                            <button className="btn btn-primary" onClick={handleAddInstallment} disabled={saving}>
                                {saving ? 'Saving...' : 'Save Installment'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Add Loan Modal */}
            {showAddModal && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
                    <div className="card" style={{ width: '100%', maxWidth: '500px', backgroundColor: 'var(--color-surface)', position: 'relative' }}>
                        <button
                            style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer' }}
                            onClick={() => setShowAddModal(false)}
                        >
                            <X size={20} />
                        </button>
                        <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>
                            {activeTab === 'borrowed' ? 'Record Borrowed Money' : 'Give Loan'}
                        </h2>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Person / Entity Name</label>
                                <input type="text" className="input" placeholder="e.g. Ali Raza" name="party_name" value={formData.party_name} onChange={handleInputChange} />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Total Amount</label>
                                    <input type="number" className="input" placeholder="0" name="total_amount" value={formData.total_amount} onChange={handleInputChange} />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Amount Already Paid</label>
                                    <input type="number" className="input" placeholder="0" name="paid_amount" value={formData.paid_amount} onChange={handleInputChange} />
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Due Date</label>
                                    <input type="date" className="input" name="due_date" value={formData.due_date} onChange={handleInputChange} />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Status</label>
                                    <select className="input" name="status" value={formData.status} onChange={handleInputChange}>
                                        <option value="Active">Active</option>
                                        <option value="Overdue">Overdue</option>
                                        <option value="Settled">Settled</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
                            <button className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                            <button className="btn btn-primary" onClick={handleAddLoan} disabled={saving}>
                                {saving ? 'Saving...' : 'Save Record'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

export default Loans;
