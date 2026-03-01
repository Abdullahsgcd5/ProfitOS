import { supabase } from '../supabaseClient';

export const settingsService = {
    // Fetch combined settings (Business + User configs)
    getSettings: async (businessId, userId) => {
        try {
            // 1. Fetch Business Settings
            const { data: businessData, error: bizError } = await supabase
                .from('businesses')
                .select('name, address, phone, email, ntn, logo_url, invoice_style, email_low_stock, email_daily_summary, sms_errors, currency')
                .eq('id', businessId)
                .single();

            if (bizError) throw bizError;

            // 2. Fetch User Personal Settings
            const { data: userData, error: userError } = await supabase
                .from('users')
                .select('theme')
                .eq('id', userId)
                .single();

            if (userError) throw userError;

            // Merge and return
            return {
                businessName: businessData.name || '',
                address: businessData.address || '',
                phone: businessData.phone || '',
                email: businessData.email || '',
                ntn: businessData.ntn || '',
                logo: businessData.logo_url || null,
                invoiceStyle: businessData.invoice_style || 'Modern Clean',
                emailLowStock: businessData.email_low_stock ?? true,
                emailDailySummary: businessData.email_daily_summary ?? true,
                smsErrors: businessData.sms_errors ?? false,
                currency: businessData.currency || 'PKR (Rs)',
                theme: userData.theme || 'light'
            };
        } catch (error) {
            console.error('Error fetching settings:', error);
            throw error;
        }
    },

    // Update settings in database
    updateSettings: async (businessId, userId, newSettings) => {
        try {
            // 1. Update Business Settings
            const bizPayload = {
                name: newSettings.businessName,
                address: newSettings.address,
                phone: newSettings.phone,
                email: newSettings.email,
                ntn: newSettings.ntn,
                logo_url: newSettings.logo,
                invoice_style: newSettings.invoiceStyle,
                email_low_stock: newSettings.emailLowStock,
                email_daily_summary: newSettings.emailDailySummary,
                sms_errors: newSettings.smsErrors,
                currency: newSettings.currency
            };

            const { error: bizError } = await supabase
                .from('businesses')
                .update(bizPayload)
                .eq('id', businessId);

            if (bizError) {
                throw bizError;
            }

            // 2. Update User Personal Settings
            const userPayload = {
                theme: newSettings.theme
            };

            const { error: userError } = await supabase
                .from('users')
                .update(userPayload)
                .eq('id', userId);

            if (userError) throw userError;

            return true;
        } catch (error) {
            console.error('Error updating settings:', error);
            throw error;
        }
    }
};
