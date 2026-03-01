import React, { useState, useEffect } from 'react';
import { Search, Plus, Edit, Trash2, Phone, Mail, MapPin } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { customerService } from '../services/customerService';

const Customers = () => {
    const { businessId, hasPermission } = useAuth();
    const canManageCustomers = hasPermission('manage_sales'); // Tying customers to sales permission

    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    const [showCustomerModal, setShowCustomerModal] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [currentCustomer, setCurrentCustomer] = useState(null);
    const [formData, setFormData] = useState({ name: '', phone: '', email: '', address: '' });
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (businessId) {
            fetchCustomers();
        }
    }, [businessId]);

    const fetchCustomers = async () => {
        setLoading(true);
        try {
            const data = await customerService.getCustomers(businessId);
            setCustomers(data || []);
        } catch (error) {
            console.error("Failed to fetch customers", error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => setSearchQuery(e.target.value);

    // Filter logic
    const filteredCustomers = customers.filter(customer => {
        const query = searchQuery.toLowerCase();
        return (
            (customer.name && customer.name.toLowerCase().includes(query)) ||
            (customer.phone && customer.phone.toLowerCase().includes(query)) ||
            (customer.email && customer.email.toLowerCase().includes(query))
        );
    });

    const openAddModal = () => {
        setIsEditing(false);
        setCurrentCustomer(null);
        setFormData({ name: '', phone: '', email: '', address: '' });
        setShowCustomerModal(true);
    };

    const openEditModal = (customer) => {
        setIsEditing(true);
        setCurrentCustomer(customer);
        setFormData({
            name: customer.name || '',
            phone: customer.phone || '',
            email: customer.email || '',
            address: customer.address || ''
        });
        setShowCustomerModal(true);
    };

    const handleCloseModal = () => {
        setShowCustomerModal(false);
        setFormData({ name: '', phone: '', email: '', address: '' });
    };

    const handleSaveCustomer = async (e) => {
        e.preventDefault();
        if (!formData.name.trim()) {
            alert("Customer Name is required.");
            return;
        }

        setIsSaving(true);
        try {
            if (isEditing && currentCustomer) {
                await customerService.updateCustomer(currentCustomer.id, formData);
            } else {
                const newCustomer = { ...formData, business_id: businessId };
                await customerService.addCustomer(newCustomer);
            }
            await fetchCustomers();
            handleCloseModal();
        } catch (error) {
            console.error("Failed to save customer", error);
            alert("Failed to save customer. Please try again.");
        } finally {
            setIsSaving(false);
        }
    };

    const handleDeleteCustomer = async (id) => {
        if (!window.confirm("Are you sure you want to delete this customer? This action cannot be undone.")) return;

        try {
            await customerService.deleteCustomer(id);
            setCustomers(customers.filter(c => c.id !== id));
        } catch (error) {
            console.error("Failed to delete customer", error);
            alert("Failed to delete customer. Ensure they have no linked sales records.");
        }
    };

    if (!canManageCustomers) {
        return (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-danger)' }}>
                <h2>Access Denied</h2>
                <p>You do not have permission to view or manage customers. Please contact your administrator.</p>
            </div>
        );
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '2rem' }}>

            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Customer Management</h1>
                <button className="btn btn-primary" onClick={openAddModal}>
                    <Plus size={18} /> Add Customer
                </button>
            </div>

            {/* Search and Filters Row */}
            <div className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'center', padding: '1rem 1.5rem' }}>
                <div style={{ flex: '1', position: 'relative' }}>
                    <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
                    <input
                        type="text"
                        className="input"
                        placeholder="Search by Name, Phone, or Email..."
                        style={{ paddingLeft: '2.5rem' }}
                        value={searchQuery}
                        onChange={handleSearch}
                    />
                </div>
            </div>

            {/* Customer List */}
            <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ backgroundColor: 'var(--color-bg)', borderBottom: '1px solid var(--color-border)' }}>
                            <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Name</th>
                            <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Contact Info</th>
                            <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Total Purchases</th>
                            <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem', textAlign: 'center' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="4" style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                                    Loading customers...
                                </td>
                            </tr>
                        ) : filteredCustomers.length === 0 ? (
                            <tr>
                                <td colSpan="4" style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                                    {searchQuery ? 'No customers found matching your search.' : 'No customers found. Click "Add Customer" to get started.'}
                                </td>
                            </tr>
                        ) : (
                            filteredCustomers.map(customer => (
                                <tr key={customer.id} style={{ borderBottom: '1px solid var(--color-border)', '&:hover': { backgroundColor: 'var(--color-bg)' } }}>
                                    <td style={{ padding: '1rem' }}>
                                        <div style={{ fontWeight: '600', color: 'var(--color-text)' }}>{customer.name}</div>
                                        {customer.address && <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.25rem' }}><MapPin size={12} />{customer.address}</div>}
                                    </td>
                                    <td style={{ padding: '1rem' }}>
                                        {customer.phone && <div style={{ fontSize: '0.875rem', color: 'var(--color-text)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}><Phone size={14} color="var(--color-text-muted)" /> {customer.phone}</div>}
                                        {customer.email && <div style={{ fontSize: '0.875rem', color: 'var(--color-text)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Mail size={14} color="var(--color-text-muted)" /> {customer.email}</div>}
                                        {!customer.phone && !customer.email && <span style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>No contact info</span>}
                                    </td>
                                    <td style={{ padding: '1rem', fontWeight: '600', color: 'var(--color-success)' }}>
                                        Rs {(customer.total_purchases || 0).toLocaleString()}
                                    </td>
                                    <td style={{ padding: '1rem', display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                                        <button className="btn btn-secondary" style={{ padding: '0.5rem' }} onClick={() => openEditModal(customer)} title="Edit Customer">
                                            <Edit size={16} />
                                        </button>
                                        <button className="btn btn-secondary" style={{ padding: '0.5rem', color: 'var(--color-danger)', borderColor: 'var(--color-danger)' }} onClick={() => handleDeleteCustomer(customer.id)} title="Delete Customer">
                                            <Trash2 size={16} />
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Add/Edit Customer Modal */}
            {showCustomerModal && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                    <div className="card" style={{ width: '100%', maxWidth: '500px', margin: '1rem' }}>
                        <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>{isEditing ? 'Edit Customer' : 'Add New Customer'}</h2>

                        <form onSubmit={handleSaveCustomer} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Customer Name <span style={{ color: 'red' }}>*</span></label>
                                <input
                                    type="text"
                                    className="input"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    placeholder="e.g. Ali Raza"
                                />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Phone Number</label>
                                    <input
                                        type="tel"
                                        className="input"
                                        value={formData.phone}
                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                        placeholder="e.g. +92 300 1234567"
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Email Address</label>
                                    <input
                                        type="email"
                                        className="input"
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        placeholder="ali@example.com"
                                    />
                                </div>
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Shipping Address</label>
                                <textarea
                                    className="input"
                                    rows="3"
                                    value={formData.address}
                                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                    placeholder="Enter full address..."
                                    style={{ resize: 'vertical' }}
                                />
                            </div>

                            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={handleCloseModal}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={isSaving}>
                                    {isSaving ? 'Saving...' : (isEditing ? 'Update Customer' : 'Add Customer')}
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
