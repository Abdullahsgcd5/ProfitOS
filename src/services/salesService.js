import { supabase } from '../supabaseClient';

export const salesService = {
    async getSales(businessId) {
        if (!businessId) return [];
        const { data, error } = await supabase
            .from('sales')
            .select('*')
            .eq('business_id', businessId)
            .order('created_at', { ascending: false });
        if (error) throw error;
        return data || [];
    },

    async createSale(saleData, businessId) {
        if (!businessId) throw new Error("Business ID is required");

        const saleWithTenant = {
            ...saleData,
            business_id: businessId
        };

        const { data, error } = await supabase
            .from('sales')
            .insert([saleWithTenant])
            .select('*')
            .single();
        if (error) throw error;
        return data;
    },

    async deleteSale(id) {
        const { error } = await supabase
            .from('sales')
            .delete()
            .eq('id', id);
        if (error) throw error;
        return true;
    }
};
