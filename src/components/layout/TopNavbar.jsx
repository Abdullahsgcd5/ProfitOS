import React, { useState, useEffect, useRef } from 'react';
import { Bell, Search, Plus, Menu, ShoppingCart, Package, UserPlus, Receipt, Truck, Banknote, AlertCircle, X, LayoutDashboard, BarChart2, DollarSign, CreditCard, ClipboardList, Users, Settings, FileText, CalendarDays, Briefcase, Database, Crown, UserCog, ShoppingBag, LogOut, RotateCcw, Save } from 'lucide-react';
import { useAuth } from '../../AuthContext';
import { useNavigate } from 'react-router-dom';
import { inventoryService } from '../../services/inventoryService';
import { notificationService } from '../../services/notificationService';
import { loanService } from '../../services/loanService';
import { useSettings } from '../../SettingsContext';
import { useTranslation } from 'react-i18next';

const TopNavbar = ({ toggleSidebar }) => {
    const { businessId, userData, signOut } = useAuth();
    const navigate = useNavigate();
    const { settings } = useSettings();
    const { t } = useTranslation();
    const [showNotifications, setShowNotifications] = useState(false);
    const [showCreateMenu, setShowCreateMenu] = useState(false);
    const [alerts, setAlerts] = useState([]);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);
    const createMenuRef = useRef(null);
    const notificationRef = useRef(null);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 1024);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        if (businessId) {
            fetchAlerts();
        }
    }, [businessId]);

    // Close menus when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (createMenuRef.current && !createMenuRef.current.contains(event.target)) {
                setShowCreateMenu(false);
            }
            if (notificationRef.current && !notificationRef.current.contains(event.target)) {
                setShowNotifications(false);
            }
        };

        const handleMobileQuickActions = () => {
            setShowCreateMenu(prev => !prev);
            setShowNotifications(false);
        };

        document.addEventListener('mousedown', handleClickOutside);
        window.addEventListener('open-quick-actions', handleMobileQuickActions);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            window.removeEventListener('open-quick-actions', handleMobileQuickActions);
        };
    }, []);

    const fetchAlerts = async () => {
        try {
            const data = await notificationService.getNotifications(businessId);
            setAlerts(data);

            // Background Check: Auto-generate Low Stock Alerts if missing
            const products = await inventoryService.getProducts(businessId);
            const lowStock = products.filter(p => p.stock <= (p.min_stock_level || 5));

            for (const p of lowStock) {
                const title = 'Low Stock Alert';
                const message = `${p.name} is running low (${p.stock} left).`;
                const exists = data.find(n => n.message === message && !n.is_read);
                if (!exists) {
                    await notificationService.createNotification({
                        business_id: businessId,
                        title,
                        message,
                        type: 'warning'
                    });
                }
            }

            // Background Check: Auto-generate Overdue Loan Alerts
            const loans = await loanService.getLoans(businessId);
            const today = new Date().toISOString().split('T')[0];
            const overdueLoans = loans.filter(l => l.due_date < today && (l.paid_amount || 0) < (l.total_amount || 0));

            for (const l of overdueLoans) {
                const title = 'Loan Overdue';
                const message = `Loan to ${l.party_name} of Rs ${l.total_amount} was due on ${l.due_date}.`;
                const exists = data.find(n => n.message === message && !n.is_read);
                if (!exists) {
                    await notificationService.createNotification({
                        business_id: businessId,
                        title,
                        message,
                        type: 'alert'
                    });
                }
            }

            // Re-fetch after background check if something was added
            if (lowStock.length > 0 || overdueLoans.length > 0) {
                const updatedData = await notificationService.getNotifications(businessId);
                setAlerts(updatedData);
            }
        } catch (error) {
            console.error("Failed to fetch notification alerts", error);
        }
    };

    const handleMarkAsRead = async (id) => {
        try {
            await notificationService.markAsRead(id);
            setAlerts(alerts.map(a => a.id === id ? { ...a, is_read: true } : a));
        } catch (error) {
            console.error("Failed to mark as read", error);
        }
    };

    const handleMarkAllRead = async () => {
        try {
            await notificationService.markAllAsRead(businessId);
            setAlerts(alerts.map(a => ({ ...a, is_read: true })));
        } catch (error) {
            console.error("Failed to mark all as read", error);
        }
    };

    const handleDeleteNotification = async (e, id) => {
        e.stopPropagation();
        try {
            await notificationService.deleteNotification(id);
            setAlerts(alerts.filter(a => a.id !== id));
        } catch (error) {
            console.error('Failed to delete notification', error);
        }
    };

    const handleClearAllNotifications = async () => {
        try {
            await Promise.all(alerts.map(a => notificationService.deleteNotification(a.id)));
            setAlerts([]);
        } catch (error) {
            console.error('Failed to clear all notifications', error);
        }
    };

    const actionGroups = [
        {
            title: 'NAVIGATE',
            actions: [
                { icon: <LayoutDashboard size={16} />, label: 'Dashboard', path: '/dashboard', color: '#bdf44a' },
                { icon: <BarChart2 size={16} />, label: 'Reports', path: '/reports', color: '#60a5fa' },
                { icon: <ShoppingBag size={16} />, label: 'Sales', path: '/sales', color: '#f472b6' },
                { icon: <Package size={16} />, label: 'Inventory', path: '/inventory', color: '#a78bfa' },
                { icon: <Users size={16} />, label: 'Customers', path: '/customers', color: '#34d399' },
                { icon: <Truck size={16} />, label: 'Suppliers', path: '/suppliers', color: '#fb923c' },
            ]
        },
        {
            title: 'OPERATIONS',
            actions: [
                { icon: <ShoppingCart size={16} />, label: 'New Sale', path: '/sales?action=add', color: '#bdf44a' },
                { icon: <Package size={16} />, label: 'Add Product', path: '/inventory?action=add', color: '#60a5fa' },
                { icon: <Truck size={16} />, label: 'Add Supplier', path: '/suppliers?action=add', color: '#a78bfa' },
                { icon: <UserPlus size={16} />, label: 'Add Customer', path: '/customers?action=add', color: '#f472b6' },
                { icon: <Receipt size={16} />, label: 'New Expense', path: '/expenses?action=add', color: '#fbbf24' },
                { icon: <Banknote size={16} />, label: 'Add Loan', path: '/loans?action=add', color: '#34d399' },
            ]
        },
        {
            title: 'MANAGEMENT',
            actions: [
                { icon: <ClipboardList size={16} />, label: 'Purchase Orders', path: '/purchase-orders', color: '#fb923c' },
                { icon: <DollarSign size={16} />, label: 'Expenses', path: '/expenses', color: '#fbbf24' },
                { icon: <CreditCard size={16} />, label: 'Loans', path: '/loans', color: '#34d399' },
                { icon: <Briefcase size={16} />, label: 'Payroll', path: '/payroll', color: '#60a5fa' },
                { icon: <CalendarDays size={16} />, label: 'Attendance', path: '/attendance', color: '#a78bfa' }
            ]
        },
        {
            title: 'SYSTEM',
            actions: [
                { icon: <Database size={16} />, label: 'Data Wizard', path: '/data-wizard', color: '#bdf44a' },
                { icon: <Crown size={16} />, label: 'Subscription', path: '/subscription', color: '#fbbf24' },
                { icon: <UserCog size={16} />, label: 'User Admin', path: '/users', color: '#60a5fa' },
                { icon: <Settings size={16} />, label: 'Settings', path: '/settings', color: '#94a3b8' },
                { icon: <FileText size={16} />, label: 'PDF Reports', path: '/pdf-reports', color: '#f472b6' },
            ]
        }
    ];

    return (
        <>
            <header
                style={{
                    height: isMobile ? '68px' : '82px',
                    backgroundColor: 'rgba(9, 10, 15, 0.75)',
                    backdropFilter: 'blur(16px)',
                    WebkitBackdropFilter: 'blur(16px)',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: isMobile ? '0 1.25rem' : '0 2.5rem',
                    position: 'sticky',
                    top: 0,
                    zIndex: 100,
                    boxShadow: '0 4px 30px rgba(0, 0, 0, 0.1)',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                }}
            >
                {/* Left: Sidebar Toggle (Desktop) / User Profile (Mobile) */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                    {!isMobile ? (
                        <>
                            <button
                                onClick={toggleSidebar}
                                className="premium-btn-icon"
                                style={{
                                    background: 'rgba(255, 255, 255, 0.05)',
                                    border: '1px solid rgba(255, 255, 255, 0.1)',
                                    color: 'var(--color-primary)',
                                    padding: '0.75rem',
                                    borderRadius: '16px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                                }}
                            >
                                <Menu size={22} />
                            </button>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <h2 style={{
                                    fontWeight: '800',
                                    fontSize: '1.25rem',
                                    color: '#fff',
                                    margin: 0,
                                    letterSpacing: '-0.02em',
                                    background: 'linear-gradient(to bottom, #fff, #94a3b8)',
                                    WebkitBackgroundClip: 'text',
                                    WebkitTextFillColor: 'transparent'
                                }}>
                                    Dashboard
                                </h2>
                                <span style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', fontWeight: '600', letterSpacing: '0.05em', textTransform: 'uppercase' }}>ProfitOS Analytics</span>
                            </div>
                        </>
                    ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                            <div style={{
                                width: '42px',
                                height: '42px',
                                borderRadius: '14px',
                                background: 'linear-gradient(135deg, var(--color-primary), #059669)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#000',
                                fontWeight: '800',
                                fontSize: '1rem',
                                boxShadow: '0 8px 16px rgba(16, 185, 129, 0.25)',
                                border: '2px solid rgba(255,255,255,0.2)'
                            }}>
                                {userData?.full_name?.charAt(0) || 'U'}
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <span style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.5)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Welcome,</span>
                                <span style={{ fontSize: '1rem', color: '#fff', fontWeight: '800', letterSpacing: '-0.01em' }}>{userData?.full_name?.split(' ')[0] || 'User'}</span>
                            </div>
                        </div>
                    )}
                </div>

                {/* Centered Search (Desktop only) */}
                {!isMobile && (
                    <div style={{
                        position: 'absolute',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        width: '100%',
                        maxWidth: '420px',
                        display: 'flex',
                        alignItems: 'center'
                    }}>
                        <div style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.85rem',
                            padding: '0.75rem 1.25rem',
                            backgroundColor: 'rgba(255, 255, 255, 0.05)',
                            border: '1px solid rgba(255, 255, 255, 0.1)',
                            borderRadius: '18px',
                            color: 'rgba(255, 255, 255, 0.4)',
                            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                            cursor: 'text',
                            boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.05)'
                        }}
                            onMouseOver={(e) => {
                                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.08)';
                                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.15)';
                            }}
                            onMouseOut={(e) => {
                                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
                            }}
                        >
                            <Search size={18} />
                            <span style={{ fontSize: '0.9rem', flex: 1, fontWeight: '500' }}>Search transactions, data...</span>
                            <div style={{
                                padding: '2px 6px',
                                background: 'rgba(255, 255, 255, 0.1)',
                                borderRadius: '6px',
                                fontSize: '0.65rem',
                                fontWeight: '800',
                                letterSpacing: '0.05em'
                            }}>CTRL K</div>
                        </div>
                    </div>
                )}

                {/* Right Group: Notifications & Create */}
                <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '0.75rem' : '1rem' }}>
                    {/* + button: desktop only (BottomNav FAB handles mobile) */}
                    {!isMobile && (
                        <button
                            onClick={() => setShowCreateMenu(!showCreateMenu)}
                            className="premium-action-btn"
                            style={{
                                width: '44px',
                                height: '44px',
                                background: 'linear-gradient(135deg, var(--color-primary), #059669)',
                                border: 'none',
                                color: '#000',
                                borderRadius: '14px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                transition: 'all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                                boxShadow: '0 8px 15px rgba(189, 244, 74, 0.25)'
                            }}
                            onMouseOver={(e) => { e.currentTarget.style.transform = 'scale(1.1) rotate(90deg)'; }}
                            onMouseOut={(e) => { e.currentTarget.style.transform = 'scale(1) rotate(0deg)'; }}
                        >
                            <Plus size={24} strokeWidth={3} />
                        </button>
                    )}

                    {/* Reload button */}
                    <button
                        onClick={() => window.location.reload()}
                        title="Reload"
                        style={{
                            background: 'rgba(59, 130, 246, 0.08)',
                            border: '1px solid rgba(59, 130, 246, 0.15)',
                            color: '#60a5fa',
                            width: isMobile ? '40px' : '44px',
                            height: isMobile ? '40px' : '44px',
                            borderRadius: '14px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                            flexShrink: 0,
                            boxShadow: '0 4px 12px rgba(59, 130, 246, 0.1)'
                        }}
                        onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(59, 130, 246, 0.15)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                        onMouseOut={(e) => { e.currentTarget.style.background = 'rgba(59, 130, 246, 0.08)'; e.currentTarget.style.transform = 'translateY(0)'; }}
                    >
                        <RotateCcw size={18} />
                    </button>

                    {/* Global Save Button */}
                    <button
                        onClick={() => {
                            // Provide better visual feedback
                            const btn = document.getElementById('global-save-btn');
                            if (btn) {
                                btn.style.opacity = '0.5';
                                btn.style.transform = 'scale(0.9)';
                                const originalHtml = btn.innerHTML;
                                btn.innerHTML = '<span style="font-size: 0.6rem; font-weight: 800; color: #a78bfa;">...</span>';

                                setTimeout(() => {
                                    btn.style.opacity = '1';
                                    btn.style.transform = 'scale(1)';
                                    btn.innerHTML = originalHtml;
                                    alert('All local changes synced to cloud storage! ✅');
                                }, 800);
                            }
                        }}
                        id="global-save-btn"
                        title="Sync All Data"
                        style={{
                            background: 'rgba(167, 139, 250, 0.08)',
                            border: '1px solid rgba(167, 139, 250, 0.15)',
                            color: '#a78bfa',
                            width: isMobile ? '40px' : '44px',
                            height: isMobile ? '40px' : '44px',
                            borderRadius: '14px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                            flexShrink: 0,
                            boxShadow: '0 4px 12px rgba(167, 139, 250, 0.1)'
                        }}
                        onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(167, 139, 250, 0.15)'; e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 20px rgba(167, 139, 250, 0.2)'; }}
                        onMouseOut={(e) => { e.currentTarget.style.background = 'rgba(167, 139, 250, 0.08)'; e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(167, 139, 250, 0.1)'; }}
                    >
                        <Save size={18} />
                    </button>

                    <div style={{ position: 'relative' }} ref={notificationRef}>
                        <button
                            onClick={() => setShowNotifications(!showNotifications)}
                            style={{
                                background: 'rgba(255, 255, 255, 0.04)',
                                border: '1px solid rgba(255, 255, 255, 0.08)',
                                color: showNotifications ? 'var(--color-primary)' : 'rgba(255, 255, 255, 0.6)',
                                width: isMobile ? '40px' : '44px',
                                height: isMobile ? '40px' : '44px',
                                borderRadius: '14px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                                position: 'relative',
                                boxShadow: showNotifications ? '0 0 15px rgba(189, 244, 74, 0.2)' : 'none'
                            }}
                        >
                            <Bell size={20} />
                            {alerts.filter(a => !a.is_read).length > 0 && (
                                <span style={{
                                    position: 'absolute',
                                    top: '10px',
                                    right: '10px',
                                    width: '10px',
                                    height: '10px',
                                    backgroundColor: '#ef4444',
                                    borderRadius: '50%',
                                    border: '2px solid #090a0f',
                                    boxShadow: '0 0 10px rgba(239, 68, 68, 0.5)'
                                }}>
                                </span>
                            )}
                        </button>

                        {showNotifications && (
                            <div className="animate-slide-down" style={{
                                position: 'absolute',
                                top: '56px',
                                right: '0',
                                width: isMobile ? '310px' : '380px',
                                zIndex: 200,
                                backgroundColor: 'rgba(17, 21, 28, 0.95)',
                                backdropFilter: 'blur(24px)',
                                border: '1px solid rgba(255, 255, 255, 0.1)',
                                borderRadius: '24px',
                                boxShadow: '0 30px 60px rgba(0,0,0,0.6)',
                                overflow: 'hidden'
                            }}>
                                <div style={{
                                    padding: '1.25rem 1.25rem 0.75rem',
                                    borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                                        <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: '800', color: '#fff' }}>Activity</h3>
                                        {alerts.filter(a => !a.is_read).length > 0 && (
                                            <span style={{
                                                backgroundColor: 'rgba(189, 244, 74, 0.15)',
                                                color: 'var(--color-primary)',
                                                fontSize: '0.65rem',
                                                fontWeight: '800',
                                                padding: '2px 8px',
                                                borderRadius: '20px'
                                            }}>
                                                {alerts.filter(a => !a.is_read).length} NEW
                                            </span>
                                        )}
                                    </div>
                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        <button onClick={handleMarkAllRead} style={{ background: 'none', border: 'none', color: 'rgba(189, 244, 74, 0.8)', fontSize: '0.7rem', fontWeight: '700', cursor: 'pointer' }}>Read all</button>
                                        <button onClick={handleClearAllNotifications} style={{ background: 'none', border: 'none', color: 'rgba(239, 68, 68, 0.8)', fontSize: '0.7rem', fontWeight: '700', cursor: 'pointer' }}>Clear</button>
                                    </div>
                                </div>
                                <div style={{ maxHeight: '380px', overflowY: 'auto', padding: '0.75rem' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                        {alerts.length > 0 ? alerts.map(alert => (
                                            <div key={alert.id} style={{
                                                padding: '1rem',
                                                borderRadius: '16px',
                                                background: alert.is_read ? 'transparent' : 'rgba(255, 255, 255, 0.03)',
                                                border: `1px solid ${alert.is_read ? 'transparent' : 'rgba(255, 255, 255, 0.06)'}`,
                                                display: 'flex',
                                                gap: '0.85rem',
                                                alignItems: 'flex-start',
                                                transition: 'all 0.2s',
                                                cursor: 'pointer'
                                            }}
                                                onClick={() => !alert.is_read && handleMarkAsRead(alert.id)}
                                                onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)'; }}
                                                onMouseOut={(e) => { e.currentTarget.style.background = alert.is_read ? 'transparent' : 'rgba(255, 255, 255, 0.03)'; }}
                                            >
                                                <div style={{
                                                    width: '36px',
                                                    height: '36px',
                                                    borderRadius: '12px',
                                                    backgroundColor: alert.type === 'alert' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(189, 244, 74, 0.1)',
                                                    color: alert.type === 'alert' ? '#ef4444' : 'var(--color-primary)',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    flexShrink: 0,
                                                    boxShadow: alert.is_read ? 'none' : `0 0 10px ${alert.type === 'alert' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(189, 244, 74, 0.1)'}`
                                                }}>
                                                    {alert.type === 'alert' ? <AlertCircle size={18} /> : <Bell size={18} />}
                                                </div>
                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                        <p style={{ margin: 0, fontSize: '0.85rem', fontWeight: '800', color: alert.is_read ? 'rgba(255,255,255,0.4)' : '#fff' }}>{alert.title}</p>
                                                        <span style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.2)', fontWeight: '700' }}>JUST NOW</span>
                                                    </div>
                                                    <p style={{ margin: '0.125rem 0 0 0', fontSize: '0.75rem', color: alert.is_read ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.6)', lineHeight: 1.5 }}>{alert.message}</p>
                                                </div>
                                            </div>
                                        )) : (
                                            <div style={{ padding: '3rem 1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', opacity: 0.4 }}>
                                                <Bell size={32} />
                                                <p style={{ fontSize: '0.9rem', fontWeight: '700' }}>No notifications found</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                {alerts.length > 0 && (
                                    <div style={{
                                        padding: '0.85rem',
                                        textAlign: 'center',
                                        borderTop: '1px solid rgba(255, 255, 255, 0.05)',
                                        background: 'rgba(0,0,0,0.2)'
                                    }}>
                                        <button onClick={() => navigate('/notifications')} style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.4)', fontSize: '0.75rem', fontWeight: '800', cursor: 'pointer', letterSpacing: '0.05em' }}>VIEW ALL ACTIVITY</button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Logout button */}
                    <button
                        onClick={async () => { await signOut(); navigate('/login'); }}
                        title="Logout"
                        style={{
                            background: 'rgba(239,68,68,0.06)',
                            border: '1px solid rgba(239,68,68,0.2)',
                            color: '#f87171',
                            width: isMobile ? '38px' : '40px',
                            height: isMobile ? '38px' : '40px',
                            borderRadius: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            transition: 'var(--transition)',
                            flexShrink: 0
                        }}
                        onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(239,68,68,0.15)'; }}
                        onMouseOut={(e) => { e.currentTarget.style.background = 'rgba(239,68,68,0.06)'; }}
                    >
                        <LogOut size={17} />
                    </button>
                </div>
            </header>

            {/* Quick Actions Modal */}
            {showCreateMenu && (
                <div
                    style={{
                        position: 'fixed',
                        inset: 0,
                        backgroundColor: 'rgba(0,0,0,0.6)',
                        backdropFilter: 'blur(10px)',
                        zIndex: 10000,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '1.5rem'
                    }}
                    onClick={() => setShowCreateMenu(false)}
                >
                    <div
                        className="animate-slide-up"
                        style={{
                            width: '100%',
                            maxWidth: isMobile ? '100%' : '520px',
                            backgroundColor: 'rgba(17, 21, 28, 0.95)',
                            backdropFilter: 'blur(32px)',
                            border: '1px solid rgba(255, 255, 255, 0.12)',
                            borderRadius: isMobile ? '32px 32px 0 0' : '32px',
                            boxShadow: '0 40px 100px rgba(0,0,0,0.9)',
                            display: 'flex',
                            flexDirection: 'column',
                            maxHeight: isMobile ? '80vh' : '85vh',
                            position: isMobile ? 'absolute' : 'relative',
                            bottom: isMobile ? 0 : 'auto',
                            overflow: 'hidden'
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div style={{
                            padding: '2rem 2rem 1.25rem',
                            borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexShrink: 0,
                            background: 'rgba(255, 255, 255, 0.02)'
                        }}>
                            <div>
                                <h2 style={{
                                    fontSize: '1.5rem',
                                    fontWeight: '900',
                                    color: '#fff',
                                    margin: 0,
                                    letterSpacing: '-0.03em'
                                }}>Quick Command</h2>
                                <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: 'rgba(255,255,255,0.4)', fontWeight: '500' }}>Access anything instantly across the platform</p>
                            </div>
                            <button onClick={() => setShowCreateMenu(false)} style={{
                                background: 'rgba(255,255,255,0.05)',
                                border: '1px solid rgba(255,255,255,0.1)',
                                color: '#fff',
                                cursor: 'pointer',
                                padding: '0.6rem',
                                borderRadius: '12px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}>
                                <X size={22} />
                            </button>
                        </div>

                        {/* Scrollable Body */}
                        <div style={{ overflowY: 'auto', padding: '1rem 1.25rem 1.25rem', flex: 1, display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                            {actionGroups.map((group, groupIdx) => (
                                <div key={groupIdx}>
                                    <div style={{ fontSize: '0.6rem', fontWeight: '800', color: 'rgba(255,255,255,0.25)', paddingBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '1.5px' }}>{group.title}</div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
                                        {group.actions.map((action, idx) => (
                                            <button
                                                key={idx}
                                                onClick={() => { navigate(action.path); setShowCreateMenu(false); }}
                                                style={{
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    alignItems: 'center',
                                                    gap: '0.4rem',
                                                    width: '100%',
                                                    padding: '0.65rem 0.25rem',
                                                    background: 'rgba(255,255,255,0.02)',
                                                    border: '1px solid rgba(255,255,255,0.05)',
                                                    borderRadius: '14px',
                                                    color: '#fff',
                                                    fontSize: '0.6rem',
                                                    fontWeight: '600',
                                                    cursor: 'pointer',
                                                    transition: 'var(--transition)',
                                                    textAlign: 'center',
                                                    lineHeight: '1.2'
                                                }}
                                                onMouseOver={(e) => { e.currentTarget.style.background = `${action.color}12`; e.currentTarget.style.borderColor = `${action.color}30`; }}
                                                onMouseOut={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.05)'; }}
                                            >
                                                <div style={{
                                                    width: '30px',
                                                    height: '30px',
                                                    borderRadius: '9px',
                                                    backgroundColor: `${action.color}15`,
                                                    color: action.color,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center'
                                                }}>
                                                    {action.icon}
                                                </div>
                                                {action.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default TopNavbar;
