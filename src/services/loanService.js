import { supabase } from '../supabaseClient';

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
        return data;
    },

    async deleteLoan(id) {
        const { error } = await supabase
            .from('loans')
            .delete()
            .eq('id', id);
        if (error) throw error;
        return true;
    }
};
