import { supabase } from '../supabaseClient';

export const loyaltyService = {
    async getCustomerBalances(customerId) {
        if (!customerId) return null;
        const { data, error } = await supabase
            .from('customers')
            .select('loyalty_points, store_credit')
            .eq('id', customerId)
            .single();
        if (error) throw error;
        return data;
    },

    async adjustLoyalty(customerId, businessId, points, type, description) {
        // 1. Log transaction
        const { error: logError } = await supabase
            .from('loyalty_transactions')
            .insert([{ customer_id: customerId, business_id: businessId, points, type, description }]);

        if (logError) throw logError;

        // 2. Fetch current
        const { data: customer } = await supabase
            .from('customers')
            .select('loyalty_points')
            .eq('id', customerId)
            .single();

        // 3. Update customer
        const newPoints = (customer.loyalty_points || 0) + points;
        const { error: updateError } = await supabase
            .from('customers')
            .update({ loyalty_points: newPoints })
            .eq('id', customerId);

        if (updateError) throw updateError;
        return newPoints;
    },

    async adjustStoreCredit(customerId, businessId, amount, type, description) {
        // 1. Log transaction
        const { error: logError } = await supabase
            .from('credit_transactions')
            .insert([{ customer_id: customerId, business_id: businessId, amount, type, description }]);

        if (logError) throw logError;

        // 2. Fetch current
        const { data: customer } = await supabase
            .from('customers')
            .select('store_credit')
            .eq('id', customerId)
            .single();

        // 3. Update customer
        const newCredit = (customer.store_credit || 0) + amount;
        const { error: updateError } = await supabase
            .from('customers')
            .update({ store_credit: newCredit })
            .eq('id', customerId);

        if (updateError) throw updateError;
        return newCredit;
    }
};
