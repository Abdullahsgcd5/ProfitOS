import React, { useState, useEffect } from 'react';
import { Search, Shield, Info, Clock, User, Activity } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { auditService } from '../services/auditService';

const AuditLogs = () => {
    const { businessId, userRole: role } = useAuth();
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState({ action_type: '', entity_type: '' });

    useEffect(() => {
        if (businessId) {
            fetchLogs();
        }
    }, [businessId, filter]);

    const fetchLogs = async () => {
        setLoading(true);
        try {
            const data = await auditService.getLogs(businessId, {
                action_type: filter.action_type || null,
                entity_type: filter.entity_type || null,
                limit: 100
            });
            setLogs(data || []);
        } catch (error) {
            console.error("Failed to fetch audit logs", error);
        } finally {
            setLoading(false);
        }
    };

    if (role !== 'owner' && role !== 'admin') {
        return (
            <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
                <Shield size={48} color="var(--color-danger)" style={{ marginBottom: '1rem' }} />
                <h2>Access Restrained</h2>
                <p>Only business owners and administrators can view system audit logs.</p>
            </div>
        );
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h1 style={{ fontSize: '1.5rem', margin: 0 }}>System Audit trail</h1>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn btn-secondary" onClick={fetchLogs}>
                        <Activity size={18} /> Refresh
                    </button>
                </div>
            </div>

            {/* Filters */}
            <div className="card glass-card" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: '200px' }}>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', marginBottom: '0.5rem' }}>Action Type</label>
                    <select
                        className="input"
                        value={filter.action_type}
                        onChange={e => setFilter({ ...filter, action_type: e.target.value })}
                    >
                        <option value="">All Actions</option>
                        <option value="SALE_CREATE">Sale Created</option>
                        <option value="SALE_DELETE">Sale Deleted</option>
                        <option value="PRODUCT_CREATE">Product Added</option>
                        <option value="PRODUCT_UPDATE">Product Edited</option>
                        <option value="PRODUCT_DELETE">Product Deleted</option>
                        <option value="USER_CREATE">User Account Created</option>
                        <option value="USER_UPDATE">User Account Updated</option>
                        <option value="USER_DELETE">User Account Deleted</option>
                        <option value="EXPENSE_CREATE">Expense Recorded</option>
                        <option value="EXPENSE_APPROVE">Expense Approved</option>
                        <option value="SETTINGS_UPDATE">System Settings Updated</option>
                        <option value="LOAN_CREATE">Loan Created</option>
                        <option value="USER_LOGIN">User Login</option>
                    </select>
                </div>
                <div style={{ flex: 1, minWidth: '200px' }}>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', marginBottom: '0.5rem' }}>Entity Type</label>
                    <select
                        className="input"
                        value={filter.entity_type}
                        onChange={e => setFilter({ ...filter, entity_type: e.target.value })}
                    >
                        <option value="">All Entities</option>
                        <option value="Sale">Sales</option>
                        <option value="Product">Inventory</option>
                        <option value="User">Accounts</option>
                        <option value="Expense">Expenses</option>
                        <option value="Loan">Loans</option>
                        <option value="Supplier">Suppliers</option>
                        <option value="Customer">Customers</option>
                        <option value="System Settings">Settings</option>
                    </select>
                </div>
            </div>

            {/* Logs Area */}
            <div className="card glass-card emerald-glow" style={{ padding: 0 }}>
                {/* Desktop view */}
                <div className="desktop-only" style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                            <tr style={{ backgroundColor: 'var(--color-bg)', borderBottom: '1px solid var(--color-border)' }}>
                                <th style={{ padding: '1rem', fontSize: '0.875rem' }}>Timestamp</th>
                                <th style={{ padding: '1rem', fontSize: '0.875rem' }}>User</th>
                                <th style={{ padding: '1rem', fontSize: '0.875rem' }}>Action</th>
                                <th style={{ padding: '1rem', fontSize: '0.875rem' }}>Entity</th>
                                <th style={{ padding: '1rem', fontSize: '0.875rem', textAlign: 'right' }}>Details</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan="5" style={{ padding: '3rem', textAlign: 'center' }}>Loading audit trail...</td></tr>
                            ) : logs.length === 0 ? (
                                <tr><td colSpan="5" style={{ padding: '3rem', textAlign: 'center' }}>No records found.</td></tr>
                            ) : (
                                logs.map(log => (
                                    <tr key={log.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                                        <td style={{ padding: '1rem', fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                <Clock size={14} /> {new Date(log.created_at).toLocaleString()}
                                            </div>
                                        </td>
                                        <td style={{ padding: '1rem', fontSize: '0.875rem', fontWeight: '500' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                                <User size={14} /> {log.users?.full_name || 'System'}
                                            </div>
                                        </td>
                                        <td style={{ padding: '1rem' }}>
                                            <span style={{
                                                padding: '0.25rem 0.6rem',
                                                borderRadius: '20px',
                                                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                                                color: 'var(--color-primary)',
                                                fontSize: '0.75rem',
                                                fontWeight: '600'
                                            }}>{log.action_type}</span>
                                        </td>
                                        <td style={{ padding: '1rem', fontSize: '0.875rem' }}>
                                            {log.entity_type} {log.entity_id && <code style={{ fontSize: '0.7rem' }}>({log.entity_id.substring(0, 8)})</code>}
                                        </td>
                                        <td style={{ padding: '1rem', textAlign: 'right' }}>
                                            <button
                                                className="btn btn-secondary btn-sm"
                                                onClick={() => alert(JSON.stringify({ old: log.old_data, new: log.new_data }, null, 2))}
                                            ><Info size={14} /> View</button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Mobile view */}
                <div className="mobile-only" style={{ padding: '1rem' }}>
                    {loading ? (
                        <div style={{ textAlign: 'center', padding: '2rem' }}>Loading activity...</div>
                    ) : logs.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '2rem' }}>No activity found.</div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {logs.map(log => (
                                <div key={log.id} className="mobile-list-card" style={{ borderLeft: '4px solid var(--color-primary)' }}>
                                    <div className="mobile-list-card-header">
                                        <div style={{ fontWeight: '600', color: 'var(--color-primary)', fontSize: '0.8rem' }}>{log.action_type}</div>
                                        <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>{new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                                    </div>
                                    <div style={{ fontSize: '0.875rem', marginBottom: '0.5rem' }}>
                                        <span style={{ fontWeight: '500' }}>{log.users?.full_name || 'System'}</span> modified <span style={{ fontWeight: '500' }}>{log.entity_type}</span>
                                    </div>
                                    <div className="mobile-list-card-footer" style={{ padding: 0, border: 'none' }}>
                                        <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                            <Calendar size={12} /> {new Date(log.created_at).toLocaleDateString()}
                                        </span>
                                        <button
                                            className="btn btn-secondary btn-sm"
                                            onClick={() => alert(JSON.stringify({ old: log.old_data, new: log.new_data }, null, 2))}
                                        >Details</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AuditLogs;
