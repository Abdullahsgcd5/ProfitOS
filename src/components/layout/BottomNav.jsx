import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { NavLink, useNavigate } from 'react-router-dom';
import {
    LayoutDashboard, PackageSearch, Settings, Plus, LineChart, X,
    BarChart2, ShoppingBag, Users, Truck, ClipboardList, DollarSign,
    CreditCard, Briefcase, CalendarDays, Database, Crown, UserCog, FileText
} from 'lucide-react';

const navLinkStyle = (isActive) => ({
    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
    gap: '3px', color: isActive ? 'var(--color-primary)' : 'var(--color-text-muted)',
    textDecoration: 'none', fontSize: '0.6rem', fontWeight: '700',
    transition: 'var(--transition)', flex: 1, height: '100%',
    position: 'relative', letterSpacing: '0.3px'
});

const actionGroups = [
    {
        title: 'NAVIGATE', emoji: '🗺️',
        actions: [
            { icon: <LayoutDashboard size={17} />, label: 'Dashboard', path: '/dashboard', color: '#bdf44a' },
            { icon: <BarChart2 size={17} />, label: 'Reports', path: '/reports', color: '#60a5fa' },
            { icon: <ShoppingBag size={17} />, label: 'Sales', path: '/sales', color: '#f472b6' },
            { icon: <PackageSearch size={17} />, label: 'Inventory', path: '/inventory', color: '#a78bfa' },
            { icon: <Users size={17} />, label: 'Customers', path: '/customers', color: '#34d399' },
            { icon: <Truck size={17} />, label: 'Suppliers', path: '/suppliers', color: '#fb923c' },
        ]
    },
    {
        title: 'MANAGEMENT', emoji: '🏢',
        actions: [
            { icon: <ClipboardList size={17} />, label: 'Orders', path: '/purchase-orders', color: '#fb923c' },
            { icon: <DollarSign size={17} />, label: 'Expenses', path: '/expenses', color: '#fbbf24' },
            { icon: <CreditCard size={17} />, label: 'Loans', path: '/loans', color: '#34d399' },
            { icon: <Briefcase size={17} />, label: 'Payroll', path: '/payroll', color: '#60a5fa' },
            { icon: <CalendarDays size={17} />, label: 'Attendance', path: '/attendance', color: '#a78bfa' }
        ]
    },
    {
        title: 'SYSTEM', emoji: '⚙️',
        actions: [
            { icon: <Database size={17} />, label: 'Data Wizard', path: '/data-wizard', color: '#bdf44a' },
            { icon: <Crown size={17} />, label: 'Subscription', path: '/subscription', color: '#fbbf24' },
            { icon: <UserCog size={17} />, label: 'User Admin', path: '/users', color: '#60a5fa' },
            { icon: <Settings size={17} />, label: 'Settings', path: '/settings', color: '#94a3b8' },
            { icon: <FileText size={17} />, label: 'PDF Reports', path: '/pdf-reports', color: '#f472b6' },
        ]
    }
];

const BottomNav = ({ inventoryAlerts = 0, analyticsAlerts = 0 }) => {
    const [showMenu, setShowMenu] = useState(false);
    const navigate = useNavigate();

    const handleAction = (path) => {
        setShowMenu(false);
        navigate(path);
    };

    const navHeight = 'var(--bottom-nav-height)';

    // Portal: renders modal directly into document.body, escaping any overflow:hidden ancestor
    const modal = showMenu ? createPortal(
        <div
            style={{
                position: 'fixed', inset: 0,
                backgroundColor: 'rgba(0,0,0,0.7)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                zIndex: 999999,
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'center',
                paddingBottom: '72px' // above bottom nav
            }}
            onClick={() => setShowMenu(false)}
        >
            <div
                className="glass-card animate-slide-up"
                style={{
                    width: 'calc(100vw - 2rem)',
                    maxWidth: '460px',
                    backgroundColor: '#11151c',
                    border: '1px solid rgba(163,230,53,0.14)',
                    borderRadius: '24px',
                    boxShadow: '0 -4px 40px rgba(0,0,0,0.9)',
                    display: 'flex', flexDirection: 'column',
                    maxHeight: '75vh', overflow: 'hidden',
                    margin: '0 1rem'
                }}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div style={{ padding: '1rem 1.25rem 0.875rem', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
                    <div>
                        <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: '800', color: '#fff' }}>Quick Actions</h2>
                        <p style={{ margin: '2px 0 0', fontSize: '0.67rem', color: 'rgba(255,255,255,0.35)' }}>Navigate or create anything instantly</p>
                    </div>
                    <button onClick={() => setShowMenu(false)} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', color: 'rgba(255,255,255,0.5)', cursor: 'pointer', padding: '5px', display: 'flex' }}>
                        <X size={16} />
                    </button>
                </div>

                {/* Body */}
                <div style={{ overflowY: 'auto', padding: '0.875rem 1.25rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '1.125rem' }}>
                    {actionGroups.map((group) => (
                        <div key={group.title}>
                            <div style={{ fontSize: '0.58rem', fontWeight: '800', color: 'rgba(255,255,255,0.22)', paddingBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '1.5px' }}>
                                {group.emoji} {group.title}
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
                                {group.actions.map((action) => (
                                    <button
                                        key={action.path}
                                        onClick={() => handleAction(action.path)}
                                        style={{
                                            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.45rem',
                                            padding: '0.75rem 0.25rem',
                                            background: 'rgba(255,255,255,0.025)',
                                            border: '1px solid rgba(255,255,255,0.05)',
                                            borderRadius: '14px',
                                            color: '#fff', fontSize: '0.62rem', fontWeight: '700',
                                            cursor: 'pointer', transition: 'all 0.15s ease',
                                            textAlign: 'center', lineHeight: '1.2'
                                        }}
                                        onTouchStart={(e) => { e.currentTarget.style.background = `${action.color}15`; e.currentTarget.style.borderColor = `${action.color}30`; }}
                                        onTouchEnd={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.025)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.05)'; }}
                                        onMouseOver={(e) => { e.currentTarget.style.background = `${action.color}15`; e.currentTarget.style.borderColor = `${action.color}30`; }}
                                        onMouseOut={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.025)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.05)'; }}
                                    >
                                        <div style={{
                                            width: '36px', height: '36px', borderRadius: '10px',
                                            background: `linear-gradient(135deg, ${action.color}25, ${action.color}10)`,
                                            border: `1px solid ${action.color}20`,
                                            color: action.color,
                                            display: 'flex', alignItems: 'center', justifyContent: 'center'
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
        </div>,
        document.body
    ) : null;

    return (
        <>
            {modal}

            {/* Bottom Nav Bar */}
            <div style={{
                position: 'fixed', bottom: 0, left: 0, right: 0,
                height: navHeight,
                backgroundColor: 'rgba(9,10,15,0.96)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                borderTop: '1px solid rgba(255,255,255,0.06)',
                display: 'flex', justifyContent: 'space-around', alignItems: 'center',
                padding: '0 0.25rem',
                zIndex: 9999,
                boxShadow: '0 -8px 30px rgba(0,0,0,0.6)'
            }}>
                <NavLink to="/dashboard" style={({ isActive }) => navLinkStyle(isActive)}>
                    <LayoutDashboard size={20} />
                    <span>Home</span>
                </NavLink>

                <NavLink to="/reports" style={({ isActive }) => navLinkStyle(isActive)}>
                    <LineChart size={20} />
                    <span>Analytics</span>
                    {analyticsAlerts > 0 && (
                        <span style={{ position: 'absolute', top: '10px', right: 'calc(50% - 14px)', width: '7px', height: '7px', backgroundColor: 'var(--color-primary)', borderRadius: '50%' }} />
                    )}
                </NavLink>

                {/* Center FAB */}
                <button
                    onClick={() => setShowMenu(prev => !prev)}
                    style={{
                        width: '52px', height: '52px', borderRadius: '16px',
                        background: showMenu
                            ? 'linear-gradient(135deg, #f87171, #ef4444)'
                            : 'linear-gradient(135deg, #bdf44a, #4ade80)',
                        border: 'none', color: '#000',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        cursor: 'pointer',
                        boxShadow: showMenu
                            ? '0 0 20px rgba(239,68,68,0.5)'
                            : '0 0 20px rgba(163,230,53,0.4), 0 4px 12px rgba(0,0,0,0.5)',
                        transition: 'all 0.2s ease',
                        transform: showMenu ? 'rotate(45deg)' : 'rotate(0deg)',
                        flexShrink: 0
                    }}
                >
                    <Plus size={26} strokeWidth={3} />
                </button>

                <NavLink to="/inventory" style={({ isActive }) => navLinkStyle(isActive)}>
                    <PackageSearch size={20} />
                    <span>Inventory</span>
                    {inventoryAlerts > 0 && (
                        <span style={{ position: 'absolute', top: '10px', right: 'calc(50% - 14px)', width: '7px', height: '7px', backgroundColor: 'var(--color-danger)', borderRadius: '50%' }} />
                    )}
                </NavLink>

                <NavLink to="/settings" style={({ isActive }) => navLinkStyle(isActive)}>
                    <Settings size={20} />
                    <span>Settings</span>
                </NavLink>
            </div>
        </>
    );
};

export default BottomNav;
