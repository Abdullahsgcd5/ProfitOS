import { supabase } from '../supabaseClient';

export const inventoryService = {
    async getProducts(businessId) {
        if (!businessId) return [];
        const { data, error } = await supabase
            .from('products')
            .select('*')
            .eq('business_id', businessId)
            .order('name', { ascending: true });
        if (error) throw error;
        return data || [];
    },

    async addProduct(product, businessId) {
        if (!businessId) throw new Error("Business ID is required");

        const productWithTenant = {
            ...product,
            business_id: businessId
        };

        const { data, error } = await supabase
            .from('products')
            .insert([productWithTenant])
            .select('*')
            .single();
        if (error) throw error;
        return data;
    },

    async updateProduct(id, updates) {
        const { data, error } = await supabase
            .from('products')
            .update(updates)
            .eq('id', id)
            .select('*')
            .single();
        if (error) throw error;
        return data;
    },

    async deleteProduct(id) {
        const { error } = await supabase
            .from('products')
            .delete()
            .eq('id', id);
        if (error) throw error;
        return true;
    }
};
