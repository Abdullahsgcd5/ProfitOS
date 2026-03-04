import { supabase } from '../supabaseClient';
import { auditService } from './auditService';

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

        await auditService.logAction({
            business_id: businessId,
            action_type: 'PRODUCT_CREATE',
            entity_type: 'Product',
            entity_id: data.id,
            new_data: data
        });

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

        await auditService.logAction({
            business_id: data.business_id,
            action_type: 'PRODUCT_UPDATE',
            entity_type: 'Product',
            entity_id: id,
            new_data: data
        });

        return data;
    },

    async deleteProduct(id) {
        // Fetch for logging
        const { data: oldData } = await supabase.from('products').select('*').eq('id', id).single();

        const { error } = await supabase
            .from('products')
            .delete()
            .eq('id', id);
        if (error) throw error;

        if (oldData) {
            await auditService.logAction({
                business_id: oldData.business_id,
                action_type: 'PRODUCT_DELETE',
                entity_type: 'Product',
                entity_id: id,
                old_data: oldData
            });
        }
        return true;
    }
};
