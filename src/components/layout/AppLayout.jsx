import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopNavbar from './TopNavbar';
import BottomNav from './BottomNav';
import { useAuth } from '../../AuthContext';
import { notificationService } from '../../services/notificationService';
import { inventoryService } from '../../services/inventoryService';

const AppLayout = () => {
    const { businessId } = useAuth();
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [isMobile, setIsMobile] = useState(false);
    const [inventoryAlerts, setInventoryAlerts] = useState(0);
    const [analyticsAlerts, setAnalyticsAlerts] = useState(0);

    const toggleSidebar = () => {
        setIsSidebarOpen(!isSidebarOpen);
    };

    const handleMobileFabClick = () => {
        window.dispatchEvent(new CustomEvent('open-quick-actions'));
    };

    // Close sidebar automatically on smaller screens
    useEffect(() => {
        const handleResize = () => {
            const mobile = window.innerWidth < 1024;
            setIsMobile(mobile);
            if (mobile) {
                setIsSidebarOpen(false);
            } else {
                setIsSidebarOpen(true);
            }
        };

        handleResize();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Fetch alert counts for BottomNav
    useEffect(() => {
        if (businessId && isMobile) {
            fetchCounts();
            const interval = setInterval(fetchCounts, 60000); // Check every minute
            return () => clearInterval(interval);
        }
    }, [businessId, isMobile]);

    const fetchCounts = async () => {
        try {
            const alerts = await notificationService.getNotifications(businessId);
            const products = await inventoryService.getProducts(businessId);

            // Inventory Alerts: Low stock notification count
            const lowStockCount = alerts.filter(a => !a.is_read && a.message.toLowerCase().includes('low stock')).length;
            setInventoryAlerts(lowStockCount || products.filter(p => p.stock <= (p.min_stock_level || 5)).length);

            // Analytics Alerts: Unread notifications that are not inventory-related
            const unreadCount = alerts.filter(a => !a.is_read).length;
            setAnalyticsAlerts(unreadCount - lowStockCount);
        } catch (error) {
            console.error("Failed to fetch mobile nav counts", error);
        }
    };

    return (
        <div className="layout-container" style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
            {!isMobile && <Sidebar isOpen={isSidebarOpen} toggleSidebar={toggleSidebar} isMobile={isMobile} />}

            <div
                className="main-area"
                style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'margin 0.3s ease',
                    overflow: 'hidden',
                    marginBottom: isMobile ? 'var(--bottom-nav-height)' : 0
                }}
            >
                <TopNavbar toggleSidebar={toggleSidebar} />

                <main
                    className="content-area"
                    style={{
                        flex: 1,
                        overflowY: 'auto',
                        padding: isMobile ? '1rem' : '1.5rem',
                        paddingBottom: isMobile ? '2rem' : '1.5rem',
                        backgroundColor: 'var(--color-bg)'
                    }}
                >
                    <Outlet />
                </main>
            </div>

            {isMobile && (
                <BottomNav
                    onFabClick={handleMobileFabClick}
                    inventoryAlerts={inventoryAlerts}
                    analyticsAlerts={analyticsAlerts}
                />
            )}
        </div>
    );
};

export default AppLayout;
