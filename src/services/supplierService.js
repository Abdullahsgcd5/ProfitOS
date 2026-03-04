import { supabase } from '../supabaseClient';
import { auditService } from './auditService';

export const supplierService = {
    async getSuppliers(businessId) {
        if (!businessId) return [];
        const { data, error } = await supabase
            .from('suppliers')
            .select('*')
            .eq('business_id', businessId)
            .order('name', { ascending: true });
        if (error) throw error;
        return data || [];
    },

    async addSupplier(supplier, businessId) {
        if (!businessId) throw new Error("Business ID is required");
        const { data, error } = await supabase
            .from('suppliers')
            .insert([{ ...supplier, business_id: businessId }])
            .select('*')
            .single();
        if (error) throw error;

        await auditService.logAction({
            business_id: businessId,
            action_type: 'SUPPLIER_CREATE',
            entity_type: 'Supplier',
            entity_id: data.id,
            new_data: data
        });

        return data;
    },

    async updateSupplier(id, updates) {
        const { data, error } = await supabase
            .from('suppliers')
            .update(updates)
            .eq('id', id)
            .select('*')
            .single();
        if (error) throw error;
        return data;
    },

    async deleteSupplier(id) {
        const { error } = await supabase
            .from('suppliers')
            .delete()
            .eq('id', id);
        if (error) throw error;
        return true;
    }
};
