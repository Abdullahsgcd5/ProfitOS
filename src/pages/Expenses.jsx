import React, { useState, useEffect } from 'react';
import { Plus, Filter, Edit, Trash2, X } from 'lucide-react';
import { expenseService } from '../services/expenseService';
import { useAuth } from '../AuthContext';

const Expenses = () => {
    const [showModal, setShowModal] = useState(false);
    const [expenses, setExpenses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Form State
    const [formData, setFormData] = useState({
        title: '',
        category: '',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        notes: ''
    });

    const { businessId } = useAuth();

    useEffect(() => {
        if (businessId) {
            fetchExpenses();
        }
    }, [businessId]);

    const fetchExpenses = async () => {
        try {
            const data = await expenseService.getExpenses(businessId);
            setExpenses(data);
        } catch (error) {
            console.error("Failed to fetch expenses", error);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleEditExpense = (expense) => {
        setFormData(expense);
        setShowModal(true);
    };

    const handleSaveExpense = async () => {
        if (!formData.title || !formData.category || !formData.amount) {
            return alert("Please fill in the title, category, and amount.");
        }

        setSaving(true);
        try {
            const expenseData = {
                title: formData.title,
                category: formData.category,
                amount: Number(formData.amount),
                date: formData.date,
                notes: formData.notes
            };

            if (formData.id) {
                const updated = await expenseService.updateExpense(formData.id, expenseData);
                setExpenses(expenses.map(e => e.id === formData.id ? updated : e));
            } else {
                const newExpense = await expenseService.addExpense(expenseData, businessId);
                setExpenses([newExpense, ...expenses]);
            }

            setShowModal(false);
            setFormData({
                title: '',
                category: '',
                amount: '',
                date: new Date().toISOString().split('T')[0],
                notes: ''
            });
        } catch (error) {
            console.error("Failed to add expense", error);
            alert("Failed to save expense.");
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteExpense = async (id) => {
        if (!window.confirm("Are you sure you want to delete this expense?")) return;

        try {
            await expenseService.deleteExpense(id);
            setExpenses(expenses.filter(e => e.id !== id));
        } catch (error) {
            console.error("Failed to delete expense", error);
            alert("Failed to delete expense.");
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '2rem' }}>

            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Expenses Tracker</h1>

                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                    <select className="input" style={{ width: 'auto', padding: '0.5rem 1rem' }}>
                        <option>All Categories</option>
                        <option>Rent</option>
                        <option>Utilities</option>
                        <option>Payroll</option>
                        <option>Marketing</option>
                        <option>Misc</option>
                    </select>

                    <div style={{ position: 'relative' }}>
                        <Filter size={16} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--color-text-muted)' }} />
                        <select className="input" style={{ paddingLeft: '2.5rem', padding: '0.5rem 0.5rem 0.5rem 2.5rem' }}>
                            <option>This Month</option>
                            <option>Last Month</option>
                            <option>This Year</option>
                        </select>
                    </div>

                    <button className="btn btn-primary" onClick={() => { setFormData({ title: '', category: '', amount: '', date: new Date().toISOString().split('T')[0], notes: '' }); setShowModal(true); }}>
                        <Plus size={18} /> Add Expense
                    </button>
                </div>
            </div>

            {/* Main Table */}
            <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ backgroundColor: 'var(--color-bg)', borderBottom: '1px solid var(--color-border)' }}>
                            <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Title</th>
                            <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Category</th>
                            <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Amount</th>
                            <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Date</th>
                            <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Notes</th>
                            <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem', textAlign: 'center' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                                    Loading expenses from database...
                                </td>
                            </tr>
                        ) : expenses.length === 0 ? (
                            <tr>
                                <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                                    No expenses recorded yet.
                                </td>
                            </tr>
                        ) : expenses.map((expense) => (
                            <tr key={expense.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                                <td style={{ padding: '1rem', fontWeight: '500' }}>{expense.title}</td>
                                <td style={{ padding: '1rem' }}>
                                    <span style={{ backgroundColor: 'var(--color-bg)', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.875rem' }}>
                                        {expense.category}
                                    </span>
                                </td>
                                <td style={{ padding: '1rem', fontWeight: '600', color: 'var(--color-danger)' }}>Rs {expense.amount.toLocaleString()}</td>
                                <td style={{ padding: '1rem', color: 'var(--color-text-muted)' }}>{expense.date}</td>
                                <td style={{ padding: '1rem', color: 'var(--color-text-muted)', fontSize: '0.875rem', maxWidth: '250px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {expense.notes}
                                </td>
                                <td style={{ padding: '1rem', display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                                    <button onClick={() => handleEditExpense(expense)} style={{ background: 'none', border: 'none', color: 'var(--color-info)', cursor: 'pointer' }}><Edit size={18} /></button>
                                    <button
                                        style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer' }}
                                        onClick={() => handleDeleteExpense(expense.id)}
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Add Expense Modal Overlay */}
            {showModal && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
                    <div className="card" style={{ width: '100%', maxWidth: '500px', backgroundColor: 'var(--color-surface)', position: 'relative' }}>
                        <button
                            style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer' }}
                            onClick={() => setShowModal(false)}
                        >
                            <X size={20} />
                        </button>
                        <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>{formData.id ? 'Edit Expense' : 'Add New Expense'}</h2>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Expense Title</label>
                                <input type="text" className="input" placeholder="e.g. Office supplies" name="title" value={formData.title} onChange={handleInputChange} />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Category</label>
                                    <select className="input" style={{ appearance: 'auto' }} name="category" value={formData.category} onChange={handleInputChange}>
                                        <option value="">Select Category</option>
                                        <option value="Rent">Rent</option>
                                        <option value="Utilities">Utilities</option>
                                        <option value="Payroll">Payroll</option>
                                        <option value="Marketing">Marketing</option>
                                        <option value="Office Supplies">Office Supplies</option>
                                        <option value="Misc">Misc</option>
                                    </select>
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Amount (PKR)</label>
                                    <input type="number" className="input" placeholder="0.00" name="amount" value={formData.amount} onChange={handleInputChange} />
                                </div>
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Date</label>
                                <input type="date" className="input" name="date" value={formData.date} onChange={handleInputChange} />
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Notes</label>
                                <textarea className="input" rows="3" placeholder="Additional details..." name="notes" value={formData.notes} onChange={handleInputChange}></textarea>
                            </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
                            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                            <button className="btn btn-primary" onClick={handleSaveExpense} disabled={saving}>
                                {saving ? 'Saving...' : formData.id ? 'Update Expense' : 'Save Expense'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

export default Expenses;
