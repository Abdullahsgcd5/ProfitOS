import React from 'react';
import { NavLink } from 'react-router-dom';
import {
    LayoutDashboard,
    PackageSearch,
    ShoppingCart,
    LineChart,
    Wallet,
    Banknote,
    Users,
    UsersRound,
    Settings,
    X,
    FileText,
    Truck,
    ClipboardList,
    Clock,
    CircleDollarSign,
    Shield,
    Database,
    LogOut,
    HelpCircle,
    Layers,
    CreditCard
} from 'lucide-react';
import { useAuth } from '../../AuthContext';
import { useTranslation } from 'react-i18next';

const Sidebar = ({ isOpen, toggleSidebar, isMobile }) => {
    const { userRole, userData, signOut } = useAuth();
    const permissions = userData?.permissions || {};
    const { t } = useTranslation();

    const allNavItems = [
        { name: 'Dashboard', category: 'OVERVIEW', translationKey: 'dashboard', path: '/dashboard', icon: <LayoutDashboard size={18} />, allowedRoles: ['owner', 'admin', 'staff'], permissionKey: 'view_dashboard' },
        { name: 'Analytics', category: 'OVERVIEW', translationKey: 'profit_reports', path: '/reports', icon: <LineChart size={18} />, allowedRoles: ['owner', 'admin'], permissionKey: 'view_profit_reports' },
        { name: 'Inventory', category: 'OVERVIEW', translationKey: 'inventory', path: '/inventory', icon: <PackageSearch size={18} />, allowedRoles: ['owner', 'admin', 'staff'], permissionKey: 'manage_inventory', badge: 2 },
        { name: 'Sales', category: 'OVERVIEW', translationKey: 'sales', path: '/sales', icon: <ShoppingCart size={18} />, allowedRoles: ['owner', 'admin', 'staff'], permissionKey: 'manage_sales' },

        { name: 'Customers', category: 'MANAGEMENT', translationKey: 'customers', path: '/customers', icon: <UsersRound size={18} />, allowedRoles: ['owner', 'admin', 'staff'], permissionKey: 'manage_customers' },
        { name: 'Suppliers', category: 'MANAGEMENT', translationKey: 'suppliers', path: '/suppliers', icon: <Truck size={18} />, allowedRoles: ['owner', 'admin', 'staff'], permissionKey: 'manage_suppliers' },
        { name: 'Orders', category: 'MANAGEMENT', translationKey: 'purchase_orders', path: '/purchase-orders', icon: <ClipboardList size={18} />, allowedRoles: ['owner', 'admin', 'staff'], permissionKey: 'manage_purchase_orders' },
        { name: 'Expenses', category: 'MANAGEMENT', translationKey: 'expenses', path: '/expenses', icon: <Wallet size={18} />, allowedRoles: ['owner', 'admin'], permissionKey: 'manage_expenses' },
        { name: 'Loans', category: 'MANAGEMENT', translationKey: 'loans', path: '/loans', icon: <Banknote size={18} />, allowedRoles: ['owner', 'admin'], permissionKey: 'manage_loans' },

        { name: 'Payroll', category: 'HR & OPERATIONAL', translationKey: 'payroll', path: '/payroll', icon: <CircleDollarSign size={18} />, allowedRoles: ['owner', 'admin'], permissionKey: 'manage_payroll' },
        { name: 'Attendance', category: 'HR & OPERATIONAL', translationKey: 'attendance', path: '/attendance', icon: <Clock size={18} />, allowedRoles: ['owner', 'admin', 'staff'], permissionKey: 'manage_attendance' },
        { name: 'Team Hub', category: 'HR & OPERATIONAL', translationKey: 'collaboration', path: '/collaboration', icon: <Layers size={18} />, allowedRoles: ['owner', 'admin', 'staff'], permissionKey: 'view_dashboard' },

        { name: 'Data Wizard', category: 'SYSTEM', translationKey: 'data_wizard', path: '/data-wizard', icon: <Database size={18} />, allowedRoles: ['owner'], permissionKey: 'use_data_wizard' },
        { name: 'Subscription', category: 'SYSTEM', translationKey: 'subscription_billing', path: '/subscription', icon: <CreditCard size={18} />, allowedRoles: ['owner', 'admin'], permissionKey: 'manage_subscription' },
        { name: 'Users', category: 'SYSTEM', translationKey: 'user_admin', path: '/users', icon: <Users size={18} />, allowedRoles: ['owner'], permissionKey: 'manage_users' },
        { name: 'Settings', category: 'SYSTEM', translationKey: 'settings', path: '/settings', icon: <Settings size={18} />, allowedRoles: ['owner', 'admin'], permissionKey: 'manage_settings' },
    ];

    const filteredItems = allNavItems.filter(item => {
        if (!userRole) return false;
        if (userRole === 'owner') return true;
        if (item.permissionKey && permissions[item.permissionKey] !== undefined) {
            return permissions[item.permissionKey];
        }
        return item.allowedRoles.includes(userRole);
    });

    const categories = [...new Set(filteredItems.map(item => item.category))];

    return (
        <>
            <div
                className="sidebar-container"
                style={{
                    width: isOpen ? '260px' : '0',
                    transform: isOpen ? 'translateX(0)' : 'translateX(-100%)',
                    transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                    backgroundColor: 'var(--color-bg)',
                    borderRight: '1px solid var(--color-border)',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    position: 'relative',
                    zIndex: 40,
                    whiteSpace: 'nowrap',
                    overflowX: 'hidden',
                }}
            >
                {/* Header/Logo */}
                <div style={{ padding: '2rem 1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '8px',
                        background: 'var(--color-primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#000',
                        fontWeight: 'bold',
                        fontSize: '1.2rem',
                        boxShadow: '0 0 15px var(--color-primary-glow)'
                    }}>
                        P
                    </div>
                    <div>
                        <h1 style={{ color: '#fff', fontSize: '1.1rem', fontWeight: '800', margin: 0, letterSpacing: '0.5px' }}>ProfitOS</h1>
                        <p style={{ color: 'var(--color-primary)', fontSize: '0.6rem', fontWeight: '700', textTransform: 'uppercase', margin: 0, letterSpacing: '1px' }}>Intelligence</p>
                    </div>
                </div>

                {/* Navigation Sections */}
                <div style={{ flex: 1, padding: '0 1rem 1.5rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                    {categories.map(category => (
                        <div key={category}>
                            <h3 style={{
                                color: 'rgba(148, 163, 184, 0.5)',
                                fontSize: '0.65rem',
                                fontWeight: '700',
                                textTransform: 'uppercase',
                                letterSpacing: '1.5px',
                                marginBottom: '0.75rem',
                                paddingLeft: '0.75rem'
                            }}>
                                {category}
                            </h3>
                            <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                {filteredItems.filter(i => i.category === category).map(item => (
                                    <NavLink
                                        key={item.path}
                                        to={item.path}
                                        style={({ isActive }) => ({
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            padding: '0.65rem 0.85rem',
                                            borderRadius: '12px',
                                            color: isActive ? '#fff' : 'var(--color-text-muted)',
                                            backgroundColor: isActive ? 'rgba(255, 255, 255, 0.04)' : 'transparent',
                                            fontWeight: isActive ? '600' : '500',
                                            transition: 'var(--transition)',
                                            textDecoration: 'none',
                                            border: isActive ? '1px solid rgba(255,255,255,0.05)' : '1px solid transparent'
                                        })}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                                            <div style={{
                                                color: 'inherit',
                                                opacity: 1,
                                                display: 'flex',
                                                alignItems: 'center'
                                            }}>{item.icon}</div>
                                            <span style={{ fontSize: '0.875rem' }}>
                                                {item.translationKey ? t(`sidebar.${item.translationKey}`) : item.name}
                                            </span>
                                        </div>
                                        {item.badge && (
                                            <span style={{
                                                backgroundColor: 'var(--color-primary)',
                                                color: '#000',
                                                fontSize: '0.65rem',
                                                fontWeight: '800',
                                                padding: '2px 6px',
                                                borderRadius: '10px',
                                                boxShadow: '0 0 8px var(--color-primary-glow)'
                                            }}>
                                                {item.badge}
                                            </span>
                                        )}
                                    </NavLink>
                                ))}
                            </nav>
                        </div>
                    ))}
                </div>

                {/* Footer / User Profile */}
                <div style={{ padding: '1rem', borderTop: '1px solid var(--color-border)', backgroundColor: 'rgba(255,255,255,0.01)' }}>
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '0.75rem',
                        borderRadius: '14px',
                        backgroundColor: 'rgba(255,255,255,0.03)',
                        border: '1px solid rgba(255,255,255,0.05)'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <div style={{
                                width: '36px',
                                height: '36px',
                                borderRadius: '10px',
                                backgroundColor: 'var(--color-primary-glow)',
                                border: '1px solid var(--color-primary)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'var(--color-primary)',
                                fontWeight: 'bold'
                            }}>
                                {userData?.full_name?.charAt(0) || userData?.name?.charAt(0) || 'U'}
                            </div>
                            <div style={{ overflow: 'hidden' }}>
                                <p style={{ color: '#fff', fontSize: '0.85rem', fontWeight: '700', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {userData?.full_name || userData?.name || 'User'}
                                </p>
                                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.65rem', margin: 0, textTransform: 'capitalize' }}>
                                    {userRole || 'Admin'}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={() => signOut()}
                            style={{
                                background: 'none',
                                border: 'none',
                                color: 'var(--color-text-muted)',
                                cursor: 'pointer',
                                padding: '4px',
                                display: 'flex',
                                alignItems: 'center',
                                transition: 'var(--transition)'
                            }}
                            onMouseOver={(e) => e.currentTarget.style.color = '#ef4444'}
                            onMouseOut={(e) => e.currentTarget.style.color = 'var(--color-text-muted)'}
                        >
                            <LogOut size={18} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Overlay for mobile */}
            {isMobile && isOpen && (
                <div
                    className="sidebar-overlay"
                    onClick={toggleSidebar}
                    style={{
                        position: 'fixed',
                        inset: 0,
                        backgroundColor: 'rgba(0,0,0,0.5)',
                        zIndex: 30,
                        backdropFilter: 'blur(4px)'
                    }}
                />
            )}
        </>
    );
};

export default Sidebar;
