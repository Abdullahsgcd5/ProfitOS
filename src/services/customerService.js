import { supabase } from '../supabaseClient';
import { auditService } from './auditService';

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

        await auditService.logAction({
            business_id: customer.business_id,
            action_type: 'CUSTOMER_CREATE',
            entity_type: 'Customer',
            entity_id: data.id,
            new_data: data
        });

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

        await auditService.logAction({
            business_id: data.business_id,
            action_type: 'CUSTOMER_UPDATE',
            entity_type: 'Customer',
            entity_id: id,
            new_data: data
        });

        return data;
    },

    async deleteCustomer(id) {
        // Fetch for logging
        const { data: oldData } = await supabase.from('customers').select('*').eq('id', id).single();

        const { error } = await supabase
            .from('customers')
            .delete()
            .eq('id', id);

        if (error) throw error;

        if (oldData) {
            await auditService.logAction({
                business_id: oldData.business_id,
                action_type: 'CUSTOMER_DELETE',
                entity_type: 'Customer',
                entity_id: id,
                old_data: oldData
            });
        }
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
