import React, { useState, useEffect } from 'react';
import { Menu, Bell, Sun, Moon, User, LogOut } from 'lucide-react';
import { useAuth } from '../../AuthContext';
import { useNavigate } from 'react-router-dom';
import { inventoryService } from '../../services/inventoryService';
import { useSettings } from '../../SettingsContext';

const TopNavbar = ({ toggleSidebar }) => {
    const { user, userData, userRole, signOut, businessId } = useAuth();
    const navigate = useNavigate();
    const { settings, toggleTheme } = useSettings();
    const theme = settings.theme;
    const [showNotifications, setShowNotifications] = useState(false);
    const [alerts, setAlerts] = useState([]);

    useEffect(() => {
        if (businessId) {
            fetchAlerts();
        }
    }, [businessId]);

    const fetchAlerts = async () => {
        try {
            const products = await inventoryService.getProducts(businessId);
            const lowStock = products.filter(p => p.stock <= 5);
            setAlerts(lowStock.map(p => ({ message: `Low Stock: ${p.name} (${p.stock} left)` })));
        } catch (error) {
            console.error("Failed to fetch notification alerts", error);
        }
    };

    const handleLogout = async () => {
        await signOut();
        navigate('/login');
    };

    return (
        <header
            style={{
                height: '70px',
                backgroundColor: 'var(--color-surface)',
                borderBottom: '1px solid var(--color-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 1.5rem',
                position: 'sticky',
                top: 0,
                zIndex: 20
            }}
        >
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <button
                    onClick={toggleSidebar}
                    style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--color-text)',
                        padding: '0.5rem',
                        borderRadius: 'var(--radius-sm)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'var(--color-bg)'}
                    onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                    <Menu size={24} />
                </button>
                <span style={{ fontWeight: '600', fontSize: '1.125rem', color: 'var(--color-text)' }}>
                    Overview
                </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <button
                    onClick={toggleTheme}
                    style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--color-text-muted)',
                        padding: '0.5rem',
                        borderRadius: '50%',
                    }}
                    onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'var(--color-bg)'}
                    onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                    {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
                </button>

                <div style={{ position: 'relative' }}>
                    <button
                        onClick={() => setShowNotifications(!showNotifications)}
                        style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--color-text-muted)',
                            padding: '0.5rem',
                            borderRadius: '50%',
                            position: 'relative',
                            cursor: 'pointer'
                        }}
                        onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'var(--color-bg)'}
                        onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                        <Bell size={20} />
                        {alerts.length > 0 && (
                            <span style={{
                                position: 'absolute',
                                top: '4px',
                                right: '4px',
                                width: '8px',
                                height: '8px',
                                backgroundColor: 'var(--color-danger)',
                                borderRadius: '50%'
                            }}></span>
                        )}
                    </button>

                    {showNotifications && (
                        <div style={{
                            position: 'absolute',
                            top: '50px',
                            right: '0',
                            width: '300px',
                            backgroundColor: 'var(--color-surface)',
                            border: '1px solid var(--color-border)',
                            borderRadius: 'var(--radius-md)',
                            boxShadow: 'var(--shadow-lg)',
                            zIndex: 50,
                            padding: '1rem'
                        }}>
                            <h3 style={{ margin: '0 0 1rem 0', fontSize: '1rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.5rem' }}>Notifications</h3>
                            {alerts.length > 0 ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', maxHeight: '300px', overflowY: 'auto' }}>
                                    {alerts.map((alert, idx) => (
                                        <div key={idx} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', paddingBottom: '0.5rem', borderBottom: idx !== alerts.length - 1 ? '1px dashed var(--color-border)' : 'none' }}>
                                            <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--color-warning)', marginTop: '4px' }}></div>
                                            <div>
                                                <p style={{ margin: 0, fontSize: '0.875rem' }}>{alert.message}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>No unwatched notifications.</p>
                            )}
                        </div>
                    )}
                </div>

                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    paddingLeft: '1rem',
                    borderLeft: '1px solid var(--color-border)',
                }}>
                    <div style={{ textAlign: 'right', display: window.innerWidth < 640 ? 'none' : 'block' }}>
                        <p style={{ margin: 0, fontWeight: '600', fontSize: '0.875rem', color: 'var(--color-primary)' }}>
                            {userData?.name || user?.user_metadata?.full_name || 'User'}
                        </p>
                        <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: '0.75rem', fontWeight: '500' }}>
                            {userRole || 'Role'} • {user?.email || 'user@biz.com'}
                        </p>
                    </div>
                    <button style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--color-bg)',
                        border: '1px solid var(--color-border)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--color-primary)'
                    }}>
                        <User size={20} />
                    </button>
                    <button
                        onClick={handleLogout}
                        title="Logout"
                        style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--color-danger)',
                            padding: '0.5rem',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer'
                        }}
                        onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)'}
                        onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                        <LogOut size={20} />
                    </button>
                </div>
            </div>
        </header>
    );
};

export default TopNavbar;
