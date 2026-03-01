import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopNavbar from './TopNavbar';

const AppLayout = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);

    const toggleSidebar = () => {
        setIsSidebarOpen(!isSidebarOpen);
    };

    // Close sidebar automatically on smaller screens
    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth < 1024) {
                setIsSidebarOpen(false);
            } else {
                setIsSidebarOpen(true);
            }
        };

        // Initial check
        handleResize();

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    return (
        <div className="layout-container" style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
            <Sidebar isOpen={isSidebarOpen} toggleSidebar={toggleSidebar} />

            <div
                className="main-area"
                style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'margin 0.3s ease',
                    overflow: 'hidden'
                }}
            >
                <TopNavbar toggleSidebar={toggleSidebar} />

                <main
                    className="content-area"
                    style={{
                        flex: 1,
                        overflowY: 'auto',
                        padding: '1.5rem',
                        backgroundColor: 'var(--color-bg)'
                    }}
                >
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default AppLayout;
