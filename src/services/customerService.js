import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const customerService = {
    async getCustomers(businessId) {
        if (!businessId) return [];
        const { data, error } = await supabase
            .from('customers')
            .select('*')
            .eq('business_id', businessId)
            .order('name', { ascending: true });

        if (error) throw error;
        return data || [];
    },

    async addCustomer(customer) {
        // Assume business_id is attached to the customer object by the caller
        const { data, error } = await supabase
            .from('customers')
            .insert([customer])
            .select('*')
            .single();

        if (error) throw error;
        return data;
    },

    async updateCustomer(id, updates) {
        const { data, error } = await supabase
            .from('customers')
            .update(updates)
            .eq('id', id)
            .select('*')
            .single();

        if (error) throw error;
        return data;
    },

    async deleteCustomer(id) {
        const { error } = await supabase
            .from('customers')
            .delete()
            .eq('id', id);

        if (error) throw error;
        return true;
    },

    async recordPurchase(customerId, amount) {
        if (!customerId || !amount) return;

        // Fetch current total
        const { data: customer, error: fetchError } = await supabase
            .from('customers')
            .select('total_purchases')
            .eq('id', customerId)
            .single();

        if (fetchError || !customer) {
            console.error('Failed to fetch customer for purchase record:', fetchError);
            return;
        }

        const newTotal = (customer.total_purchases || 0) + Number(amount);

        // Update with new total
        const { error: updateError } = await supabase
            .from('customers')
            .update({ total_purchases: newTotal })
            .eq('id', customerId);

        if (updateError) {
            console.error('Failed to record customer purchase:', updateError);
        }
    }
};
