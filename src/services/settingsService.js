import { supabase } from '../supabaseClient';
import { auditService } from './auditService';

export const settingsService = {
    // Fetch combined settings (Business + User configs)
    getSettings: async (businessId, userId) => {
        try {
            // 1. Fetch Business Settings
            const { data: businessData, error: bizError } = await supabase
                .from('businesses')
                .select('name, address, phone, email, ntn, logo_url, invoice_style, email_low_stock, email_daily_summary, sms_errors, currency, pdf_header, pdf_footer, tax_rate')
                .eq('id', businessId)
                .single();

            if (bizError) throw bizError;

            // 2. Fetch User Personal Settings
            const { data: userData, error: userError } = await supabase
                .from('users')
                .select('theme, full_name, email, language')
                .eq('id', userId)
                .single();

            if (userError) throw userError;

            // Merge and return
            return {
                businessName: businessData.name || '',
                address: businessData.address || '',
                phone: businessData.phone || '',
                businessEmail: businessData.email || '',
                ntn: businessData.ntn || '',
                logo: businessData.logo_url || null,
                invoiceStyle: businessData.invoice_style || 'Modern Clean',
                emailLowStock: businessData.email_low_stock ?? true,
                emailDailySummary: businessData.email_daily_summary ?? true,
                smsErrors: businessData.sms_errors ?? false,
                currency: businessData.currency || 'PKR (Rs)',
                pdfHeaderMessage: businessData.pdf_header || '',
                pdfFooterMessage: businessData.pdf_footer || '',
                taxRate: businessData.tax_rate || 0,
                theme: userData.theme || 'light',
                userFullName: userData.full_name || '',
                userEmail: userData.email || '',
                language: userData.language || 'en'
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
                email: newSettings.businessEmail,
                ntn: newSettings.ntn,
                logo_url: newSettings.logo,
                invoice_style: newSettings.invoiceStyle,
                email_low_stock: newSettings.emailLowStock,
                email_daily_summary: newSettings.emailDailySummary,
                sms_errors: newSettings.smsErrors,
                currency: newSettings.currency,
                pdf_header: newSettings.pdfHeaderMessage,
                pdf_footer: newSettings.pdfFooterMessage,
                tax_rate: Number(newSettings.taxRate) || 0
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
                theme: newSettings.theme,
                full_name: newSettings.userFullName,
                language: newSettings.language
            };

            const { error: userError } = await supabase
                .from('users')
                .update(userPayload)
                .eq('id', userId);

            if (userError) throw userError;

            await auditService.logAction({
                business_id: businessId,
                action_type: 'SETTINGS_UPDATE',
                entity_type: 'System Settings',
                entity_id: businessId,
                new_data: newSettings
            });

            return true;
        } catch (error) {
            console.error('Error updating settings:', error);
            throw error;
        }
    }
};
