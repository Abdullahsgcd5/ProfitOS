import { supabase } from '../supabaseClient';
import { auditService } from './auditService';

export const subscriptionService = {
    /**
     * Fetch current subscription details for a business.
     */
    async getSubscription(businessId) {
        const { data, error } = await supabase
            .from('businesses')
            .select('subscription_tier, subscription_status, next_billing_date, billing_email')
            .eq('id', businessId)
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Update the subscription tier.
     */
    async updateTier(businessId, newTier) {
        const { error } = await supabase
            .from('businesses')
            .update({ subscription_tier: newTier })
            .eq('id', businessId);

        if (error) throw error;

        // Log the plan change
        await auditService.logAction({
            business_id: businessId,
            action_type: 'PLAN_CHANGE',
            entity_type: 'Subscription',
            entity_id: businessId,
            new_data: { tier: newTier }
        });

        return true;
    },

    /**
     * Fetch invoices/billing history.
     */
    async getInvoices(businessId) {
        const { data, error } = await supabase
            .from('invoices')
            .select('*')
            .eq('business_id', businessId)
            .order('billing_date', { ascending: false });

        if (error) throw error;
        return data;
    }
};
