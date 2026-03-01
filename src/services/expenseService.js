import { supabase } from '../supabaseClient';

export const expenseService = {
    async getExpenses(businessId) {
        if (!businessId) return [];
        const { data, error } = await supabase
            .from('expenses')
            .select('*')
            .eq('business_id', businessId)
            .order('date', { ascending: false });
        if (error) throw error;
        return data || [];
    },

    async addExpense(expense, businessId) {
        if (!businessId) throw new Error("Business ID is required");

        const expenseWithTenant = {
            ...expense,
            business_id: businessId
        };

        const { data, error } = await supabase
            .from('expenses')
            .insert([expenseWithTenant])
            .select('*')
            .single();
        if (error) throw error;
        return data;
    },

    async updateExpense(id, updates) {
        const { data, error } = await supabase
            .from('expenses')
            .update(updates)
            .eq('id', id)
            .select('*')
            .single();
        if (error) throw error;
        return data;
    },

    async deleteExpense(id) {
        const { error } = await supabase
            .from('expenses')
            .delete()
            .eq('id', id);
        if (error) throw error;
        return true;
    }
};
