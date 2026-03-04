import { supabase } from '../supabaseClient';
import { auditService } from './auditService';

export const loanService = {
    async getLoans(businessId) {
        if (!businessId) return [];
        const { data, error } = await supabase
            .from('loans')
            .select('*')
            .eq('business_id', businessId)
            .order('due_date', { ascending: true });
        if (error) throw error;
        return data || [];
    },

    async addLoan(loan, businessId) {
        if (!businessId) throw new Error("Business ID is required");

        const loanWithTenant = {
            ...loan,
            business_id: businessId
        };

        const { data, error } = await supabase
            .from('loans')
            .insert([loanWithTenant])
            .select('*')
            .single();
        if (error) throw error;

        await auditService.logAction({
            business_id: businessId,
            action_type: 'LOAN_CREATE',
            entity_type: 'Loan',
            entity_id: data.id,
            new_data: data
        });

        return data;
    },

    async updateLoan(id, updates) {
        const { data, error } = await supabase
            .from('loans')
            .update(updates)
            .eq('id', id)
            .select('*')
            .single();
        if (error) throw error;

        await auditService.logAction({
            business_id: data.business_id,
            action_type: 'LOAN_UPDATE',
            entity_type: 'Loan',
            entity_id: id,
            new_data: data
        });

        return data;
    },

    async deleteLoan(id) {
        // Fetch for logging
        const { data: oldData } = await supabase.from('loans').select('*').eq('id', id).single();

        const { error } = await supabase
            .from('loans')
            .delete()
            .eq('id', id);
        if (error) throw error;

        if (oldData) {
            await auditService.logAction({
                business_id: oldData.business_id,
                action_type: 'LOAN_DELETE',
                entity_type: 'Loan',
                entity_id: id,
                old_data: oldData
            });
        }
        return true;
    }
};
