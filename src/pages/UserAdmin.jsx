import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Shield, X } from 'lucide-react';

import { userService } from '../services/userService';
import { useAuth } from '../AuthContext';

const UserAdmin = () => {
    const [showModal, setShowModal] = useState(false);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState({
        name: '', email: '', role: 'staff', status: 'Active',
        permissions: {
            view_dashboard: true,
            manage_inventory: true,
            manage_sales: true,
            view_profit_reports: false,
            manage_expenses: false,
            manage_loans: false,
            manage_settings: false,
            manage_users: false,
            view_pdf_reports: true
        }
    });

    const { businessId } = useAuth();

    const normalizeRole = (role) => {
        if (!role) return 'staff';
        const lowerRole = role.toLowerCase();
        if (lowerRole.includes('admin') || lowerRole.includes('owner')) return lowerRole.includes('owner') ? 'owner' : 'admin';
        if (lowerRole.includes('staff') || lowerRole.includes('manager')) return 'staff';
        return role;
    };

    useEffect(() => {
        if (businessId) {
            fetchUsers();
        }
    }, [businessId]);

    const fetchUsers = async () => {
        try {
            const data = await userService.getUsers(businessId);
            setUsers(data);
        } catch (error) {
            console.error("Failed to fetch users", error);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        if (type === 'checkbox') {
            setFormData(prev => ({
                ...prev,
                permissions: { ...prev.permissions, [name]: checked }
            }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleToggleAllPermissions = (checked) => {
        setFormData(prev => ({
            ...prev,
            permissions: {
                view_dashboard: checked,
                manage_inventory: checked,
                manage_sales: checked,
                view_profit_reports: checked,
                manage_expenses: checked,
                manage_loans: checked,
                manage_settings: checked,
                manage_users: checked,
                view_pdf_reports: checked
            }
        }));
    };

    const handleEditUser = (user) => {
        setFormData({
            ...user,
            name: user.full_name || '',
            role: normalizeRole(user.role),
            permissions: user.permissions || {
                view_dashboard: true,
                manage_inventory: true,
                manage_sales: true,
                view_profit_reports: false,
                manage_expenses: false,
                manage_loans: false,
                manage_settings: false,
                manage_users: false,
                view_pdf_reports: true
            }
        });
        setShowModal(true);
    };

    const handleDeleteUser = async (id) => {
        if (!window.confirm("Are you sure you want to delete this user?")) return;
        try {
            await userService.deleteUser(id);
            setUsers(users.filter(u => u.id !== id));
        } catch (error) {
            console.error("Failed to delete user", error);
            alert("Failed to delete user.");
        }
    };

    const handleSaveUser = async () => {
        if (!formData.name || !formData.email || !formData.role) return alert('Name, email, and role are required');

        setSaving(true);
        try {
            const userData = {
                name: formData.name,
                email: formData.email,
                role: formData.role,
                status: formData.id ? formData.status : 'Invited'
            };

            if (formData.id) {
                const updated = await userService.updateUser(formData.id, { ...userData, permissions: formData.permissions });
                setUsers(users.map(u => u.id === formData.id ? updated : u));
            } else {
                const newUser = await userService.addUser({ ...userData, permissions: formData.permissions }, businessId);
                setUsers([newUser, ...users]);
            }
            setShowModal(false);
            setFormData({
                name: '', email: '', role: 'staff', status: 'Active',
                permissions: {
                    view_dashboard: true,
                    manage_inventory: true,
                    manage_sales: true,
                    view_profit_reports: false,
                    manage_expenses: false,
                    manage_loans: false,
                    manage_settings: false,
                    manage_users: false,
                    view_pdf_reports: true
                }
            });
        } catch (error) {
            console.error('Failed to save user:', error);
            alert('Failed to save user.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '2rem' }}>

            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                    <h1 style={{ fontSize: '1.5rem', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Shield size={24} color="var(--color-primary)" />
                        User Administration
                    </h1>
                    <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>Manage team members and their access levels.</p>
                </div>

                <button className="btn btn-primary" onClick={() => {
                    setFormData({
                        name: '', email: '', role: 'staff', status: 'Active',
                        permissions: {
                            view_dashboard: true,
                            manage_inventory: true,
                            manage_sales: true,
                            view_profit_reports: false,
                            manage_expenses: false,
                            manage_loans: false,
                            manage_settings: false,
                            manage_users: false,
                            view_pdf_reports: true
                        }
                    });
                    setShowModal(true);
                }}>
                    <Plus size={18} /> Add User
                </button>
            </div>

            {/* Main Table */}
            <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ backgroundColor: 'var(--color-bg)', borderBottom: '1px solid var(--color-border)' }}>
                            <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Name</th>
                            <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Email</th>
                            <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Role</th>
                            <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem' }}>Status</th>
                            <th style={{ padding: '1rem', fontWeight: '600', fontSize: '0.875rem', textAlign: 'center' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="5" style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                                    Loading users from database...
                                </td>
                            </tr>
                        ) : users.length === 0 ? (
                            <tr>
                                <td colSpan="5" style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                                    No users found. Please add users or run the dummy data SQL script.
                                </td>
                            </tr>
                        ) : users.map((user) => (
                            <tr key={user.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                                <td style={{ padding: '1rem', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--color-primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.875rem' }}>
                                        {user.full_name ? user.full_name.charAt(0).toUpperCase() : '?'}
                                    </div>
                                    {user.full_name}
                                </td>
                                <td style={{ padding: '1rem', color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>{user.email}</td>
                                <td style={{ padding: '1rem' }}>
                                    <span style={{
                                        backgroundColor: user.role === 'owner' ? 'rgba(139, 92, 246, 0.1)' : 'var(--color-bg)',
                                        color: user.role === 'owner' ? '#8b5cf6' : 'inherit',
                                        padding: '0.25rem 0.5rem',
                                        borderRadius: '4px',
                                        fontSize: '0.875rem',
                                        fontWeight: user.role === 'owner' ? '600' : '500',
                                        textTransform: 'capitalize'
                                    }}>
                                        {normalizeRole(user.role)}
                                    </span>
                                </td>
                                <td style={{ padding: '1rem' }}>
                                    <span style={{
                                        color: user.status === 'Active' ? 'var(--color-success)' : user.status === 'Invited' ? 'var(--color-info)' : 'var(--color-text-muted)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.375rem',
                                        fontSize: '0.875rem'
                                    }}>
                                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: user.status === 'Active' ? 'var(--color-success)' : user.status === 'Invited' ? 'var(--color-info)' : 'var(--color-text-muted)' }}></span>
                                        {user.status}
                                    </span>
                                </td>
                                <td style={{ padding: '1rem', display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                                    <button onClick={() => handleEditUser(user)} style={{ background: 'none', border: 'none', color: 'var(--color-info)', cursor: 'pointer' }}><Edit size={18} /></button>
                                    <button
                                        onClick={() => handleDeleteUser(user.id)}
                                        style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', opacity: user.role === 'owner' ? 0.5 : 1 }}
                                        disabled={user.role === 'owner'}
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Add User Modal */}
            {showModal && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
                    <div className="card" style={{ width: '100%', maxWidth: '500px', backgroundColor: 'var(--color-surface)', position: 'relative' }}>
                        <button
                            style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', background: 'none', border: 'none', color: 'var(--color-text-muted)', cursor: 'pointer' }}
                            onClick={() => setShowModal(false)}
                        >
                            <X size={20} />
                        </button>
                        <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem' }}>{formData.id ? 'Edit User' : 'Add New User'}</h2>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Full Name</label>
                                <input type="text" className="input" placeholder="John Doe" name="name" value={formData.name} onChange={handleInputChange} />
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Email Address</label>
                                <input type="email" className="input" placeholder="user@company.com" name="email" value={formData.email} onChange={handleInputChange} />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Role</label>
                                    <select className="input" style={{ appearance: 'auto', textTransform: 'capitalize' }} name="role" value={formData.role} onChange={handleInputChange}>
                                        <option value="admin">Administrator</option>
                                        <option value="staff">Staff Member</option>
                                    </select>
                                </div>
                                {formData.id ? (
                                    <div>
                                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem' }}>Status</label>
                                        <select className="input" style={{ appearance: 'auto' }} name="status" value={formData.status} onChange={handleInputChange}>
                                            <option value="Active">Active</option>
                                            <option value="Inactive">Inactive</option>
                                            <option value="Invited">Invited</option>
                                        </select>
                                    </div>
                                ) : (
                                    <div style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', padding: '0.75rem', borderRadius: '4px', borderLeft: '4px solid #3b82f6', gridColumn: '1 / -1' }}>
                                        <p style={{ margin: 0, fontSize: '0.875rem', color: '#1d4ed8' }}>
                                            <strong>Note:</strong> To securely create their login, this team member must visit the <b>Sign Up</b> page and register using this exact email address. They will automatically be joined to your business.
                                        </p>
                                    </div>
                                )}
                            </div>

                            <div style={{ marginTop: '0.5rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                                    <label style={{ fontSize: '0.875rem', fontWeight: '500' }}>Permissions Override</label>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--color-primary)', cursor: 'pointer' }}>
                                        <input
                                            type="checkbox"
                                            onChange={(e) => handleToggleAllPermissions(e.target.checked)}
                                            checked={Object.values(formData.permissions).every(v => v)}
                                        />
                                        Override All
                                    </label>
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.875rem' }}>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <input type="checkbox" name="view_dashboard" checked={formData.permissions.view_dashboard} onChange={handleInputChange} /> Dashboard Overview
                                    </label>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <input type="checkbox" name="manage_inventory" checked={formData.permissions.manage_inventory} onChange={handleInputChange} /> Inventory Management
                                    </label>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <input type="checkbox" name="manage_sales" checked={formData.permissions.manage_sales} onChange={handleInputChange} /> Sales Management
                                    </label>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <input type="checkbox" name="view_profit_reports" checked={formData.permissions.view_profit_reports} onChange={handleInputChange} /> Profit & Reports
                                    </label>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <input type="checkbox" name="manage_expenses" checked={formData.permissions.manage_expenses} onChange={handleInputChange} /> Expenses Tracker
                                    </label>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <input type="checkbox" name="manage_loans" checked={formData.permissions.manage_loans} onChange={handleInputChange} /> Loan Management
                                    </label>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <input type="checkbox" name="manage_settings" checked={formData.permissions.manage_settings} onChange={handleInputChange} /> System Settings
                                    </label>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <input type="checkbox" name="view_pdf_reports" checked={formData.permissions.view_pdf_reports} onChange={handleInputChange} /> PDF Reports
                                    </label>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        <input type="checkbox" name="manage_users" checked={formData.permissions.manage_users} onChange={handleInputChange} /> Manage Users
                                    </label>
                                </div>
                            </div>

                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
                            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                            <button className="btn btn-primary" onClick={handleSaveUser} disabled={saving}>
                                {saving ? 'Saving...' : formData.id ? 'Update User' : 'Create User'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

export default UserAdmin;
