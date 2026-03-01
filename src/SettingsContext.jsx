import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { settingsService } from './services/settingsService';

const SettingsContext = createContext();

const defaultSettings = {
    businessName: 'ProfitOS Demo',
    currency: 'PKR (Rs)',
    address: '',
    phone: '',
    email: '',
    ntn: '',
    theme: 'light',
    invoiceStyle: 'Modern Clean',
    emailLowStock: false,
    emailDailySummary: false,
    smsErrors: false,
    logo: null
};

export const SettingsProvider = ({ children }) => {
    const { user, businessId, userData } = useAuth();
    const [settings, setSettings] = useState(defaultSettings);
    const [loadingSettings, setLoadingSettings] = useState(true);

    // Fetch settings from database when user/businessId is available
    useEffect(() => {
        const fetchSettings = async () => {
            if (!user || !businessId || !userData) {
                // If we don't have user data yet, but we are not loading, reset to defaults
                setSettings(defaultSettings);
                setLoadingSettings(false);
                return;
            }

            try {
                setLoadingSettings(true);
                // Use userData.id (database PK) instead of user.id (auth.uid) to avoid mismatch
                const data = await settingsService.getSettings(businessId, userData.id);
                setSettings(prev => ({ ...prev, ...data }));
            } catch (error) {
                console.error("Failed to load settings from DB. Using defaults.", error);
            } finally {
                setLoadingSettings(false);
            }
        };

        fetchSettings();
    }, [user, businessId, userData]);

    // Apply theme
    useEffect(() => {
        document.documentElement.setAttribute('data-theme', settings.theme);
    }, [settings.theme]);

    const updateSettings = async (newSettings) => {
        // Optimistically update UI
        setSettings(prev => ({ ...prev, ...newSettings }));

        // Persist to database
        if (userData && businessId) {
            try {
                await settingsService.updateSettings(businessId, userData.id, newSettings);
            } catch (error) {
                console.error("Failed to save settings to DB", error);
                throw error;
            }
        }
    };

    const toggleTheme = async () => {
        const newTheme = settings.theme === 'light' ? 'dark' : 'light';
        const updated = { ...settings, theme: newTheme };
        setSettings(updated);

        if (userData && businessId) {
            try {
                await settingsService.updateSettings(businessId, userData.id, updated);
            } catch (error) {
                console.error("Failed to save theme toggle to DB", error);
            }
        }
    };

    return (
        <SettingsContext.Provider value={{ settings, updateSettings, toggleTheme, loadingSettings }}>
            {children}
        </SettingsContext.Provider>
    );
};

export const useSettings = () => {
    return useContext(SettingsContext);
};
