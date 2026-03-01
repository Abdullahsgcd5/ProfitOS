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
    FileText
} from 'lucide-react';
import { useAuth } from '../../AuthContext';

const Sidebar = ({ isOpen, toggleSidebar }) => {
    const { userRole, userData } = useAuth();
    const permissions = userData?.permissions || {};

    const navItems = [
        { name: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard size={20} />, allowedRoles: ['owner', 'admin', 'staff'], permissionKey: 'view_dashboard' },
        {
            name: 'Inventory',
            path: '/inventory',
            icon: <PackageSearch size={20} />,
            allowedRoles: ['owner', 'admin', 'staff'],
            permissionKey: 'manage_inventory'
        },
        {
            name: 'Customers',
            path: '/customers',
            icon: <UsersRound size={20} />,
            allowedRoles: ['owner', 'admin', 'staff'],
            permissionKey: 'manage_sales' // Linking customer access to sales permission
        },
        {
            name: 'Sales',
            path: '/sales',
            icon: <ShoppingCart size={20} />,
            allowedRoles: ['owner', 'admin', 'staff'],
            permissionKey: 'manage_sales'
        },
        {
            name: 'Profit & Reports',
            path: '/reports',
            icon: <LineChart size={20} />,
            allowedRoles: ['owner', 'admin'],
            permissionKey: 'view_profit_reports'
        },
        { name: 'Expenses', path: '/expenses', icon: <Wallet size={20} />, allowedRoles: ['owner', 'admin'], permissionKey: 'manage_expenses' },
        { name: 'Loans', path: '/loans', icon: <Banknote size={20} />, allowedRoles: ['owner', 'admin'], permissionKey: 'manage_loans' },
        { name: 'Users', path: '/users', icon: <Users size={20} />, allowedRoles: ['owner'], permissionKey: 'manage_users' },
        { name: 'Settings', path: '/settings', icon: <Settings size={20} />, allowedRoles: ['owner', 'admin'], permissionKey: 'manage_settings' },
        { name: 'PDF Reports', path: '/pdf-reports', icon: <FileText size={20} />, allowedRoles: ['owner', 'admin', 'staff'], permissionKey: 'view_pdf_reports' },
    ].filter(item => {
        if (!userRole) return false;

        // Owner always sees everything
        if (userRole === 'owner') return true;

        // If there's an explicit permission check, it overrides role-based defaults for visibility
        if (item.permissionKey && permissions[item.permissionKey] !== undefined) {
            return permissions[item.permissionKey];
        }

        // Fallback to role-based filtering
        return item.allowedRoles.includes(userRole);
    });

    return (
        <>
            <div
                style={{
                    width: isOpen ? '260px' : '0',
                    transform: isOpen ? 'translateX(0)' : 'translateX(-100%)',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    backgroundColor: 'var(--color-surface)',
                    borderRight: '1px solid var(--color-border)',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    position: 'relative',
                    zIndex: 40,
                    whiteSpace: 'nowrap',
                    overflowX: 'hidden'
                }}
            >
                {/* Mobile close button inside sidebar */}
                <button
                    className="d-lg-none"
                    onClick={toggleSidebar}
                    style={{
                        position: 'absolute',
                        top: '1rem',
                        right: '1rem',
                        background: 'none',
                        border: 'none',
                        color: 'var(--color-text-muted)',
                        display: window.innerWidth < 1024 ? 'block' : 'none'
                    }}
                >
                    <X size={20} />
                </button>

                <div style={{ padding: '2rem 1.5rem', borderBottom: '1px solid var(--color-border)' }}>
                    <h2 style={{
                        color: 'var(--color-primary)',
                        fontSize: '1.5rem',
                        fontWeight: '700',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                    }}>
                        <div style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            background: 'linear-gradient(135deg, var(--color-primary), var(--color-primary-dark))',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'white',
                            fontWeight: 'bold'
                        }}>B</div>
                        ProfitOS
                    </h2>
                </div>

                <nav style={{ flex: 1, padding: '1.5rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', overflowY: 'auto' }}>
                    {navItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            style={({ isActive }) => ({
                                display: 'flex',
                                alignItems: 'center',
                                gap: '1rem',
                                padding: '0.875rem 1rem',
                                borderRadius: 'var(--radius-md)',
                                color: isActive ? 'var(--color-primary-dark)' : 'var(--color-text-muted)',
                                backgroundColor: isActive ? 'rgba(16, 185, 129, 0.1)' : 'transparent',
                                fontWeight: isActive ? '600' : '500',
                                transition: 'var(--transition)'
                            })}
                        >
                            <div style={{ color: 'inherit' }}>{item.icon}</div>
                            {item.name}
                        </NavLink>
                    ))}
                </nav>


            </div>

            {/* Overlay for mobile */}
            {isOpen && window.innerWidth < 1024 && (
                <div
                    onClick={toggleSidebar}
                    style={{
                        position: 'fixed',
                        inset: 0,
                        backgroundColor: 'rgba(0,0,0,0.5)',
                        zIndex: 30
                    }}
                />
            )}
        </>
    );
};

export default Sidebar;
