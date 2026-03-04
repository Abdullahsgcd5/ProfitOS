import { supabase } from '../supabaseClient';
import { auditService } from './auditService';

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

    async addExpense(expense, businessId, userRole) {
        if (!businessId) throw new Error("Business ID is required");

        const expenseWithTenant = {
            ...expense,
            business_id: businessId,
            status: userRole === 'owner' ? 'Approved' : 'Pending'
        };

        const { data, error } = await supabase
            .from('expenses')
            .insert([expenseWithTenant])
            .select('*')
            .single();
        if (error) throw error;

        await auditService.logAction({
            business_id: businessId,
            action_type: 'EXPENSE_CREATE',
            entity_type: 'Expense',
            entity_id: data.id,
            new_data: data
        });

        return data;
    },

    async approveExpense(id, adminId) {
        const { data, error } = await supabase
            .from('expenses')
            .update({ status: 'Approved', approved_by: adminId })
            .eq('id', id)
            .select('*')
            .single();
        if (error) throw error;

        await auditService.logAction({
            business_id: data.business_id,
            action_type: 'EXPENSE_APPROVE',
            entity_type: 'Expense',
            entity_id: id,
            new_data: data
        });

        return data;
    },

    async rejectExpense(id, adminId, reason) {
        const { data, error } = await supabase
            .from('expenses')
            .update({ status: 'Rejected', approved_by: adminId, rejection_reason: reason })
            .eq('id', id)
            .select('*')
            .single();
        if (error) throw error;

        await auditService.logAction({
            business_id: data.business_id,
            action_type: 'EXPENSE_REJECT',
            entity_type: 'Expense',
            entity_id: id,
            new_data: data
        });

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

        await auditService.logAction({
            business_id: data.business_id,
            action_type: 'EXPENSE_UPDATE',
            entity_type: 'Expense',
            entity_id: id,
            new_data: data
        });

        return data;
    },

    async deleteExpense(id) {
        // Fetch for logging
        const { data: oldData } = await supabase.from('expenses').select('*').eq('id', id).single();

        const { error } = await supabase
            .from('expenses')
            .delete()
            .eq('id', id);
        if (error) throw error;

        if (oldData) {
            await auditService.logAction({
                business_id: oldData.business_id,
                action_type: 'EXPENSE_DELETE',
                entity_type: 'Expense',
                entity_id: id,
                old_data: oldData
            });
        }
        return true;
    }
};
