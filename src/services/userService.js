import { supabase } from '../supabaseClient';
import { auditService } from './auditService';

export const userService = {
    async getUsers(businessId) {
        if (!businessId) return [];
        const { data, error } = await supabase
            .from('users')
            .select('*')
            .eq('business_id', businessId)
            .order('full_name', { ascending: true }); // Note: updated from 'name' to 'full_name' per new schema
        if (error) throw error;
        return data || [];
    },

    async addUser(user, businessId) {
        if (!businessId) throw new Error("Business ID is required");

        const userWithTenant = {
            full_name: user.name,
            email: user.email,
            role: user.role,
            status: user.status,
            business_id: businessId,
            permissions: user.permissions || {
                view_dashboard: true,
                manage_inventory: true,
                manage_sales: true,
                view_profit_reports: false,
                manage_expenses: false,
                manage_loans: false,
                manage_settings: false,
                manage_users: false,
                view_pdf_reports: true
            }
        };

        let { data, error } = await supabase
            .from('users')
            .insert([userWithTenant])
            .select('*')
            .single();

        // Defensive: If the 'permissions' column is missing, retry without it
        if (error && error.message.includes("permissions") && error.message.includes("column")) {
            console.warn("Permissions column missing, retrying add without permissions.");
            const cleanedUser = { ...userWithTenant };
            delete cleanedUser.permissions;

            const retry = await supabase
                .from('users')
                .insert([cleanedUser])
                .select('*')
                .single();

            data = retry.data;
            error = retry.error;
        }

        if (error) throw error;

        await auditService.logAction({
            business_id: businessId,
            action_type: 'USER_CREATE',
            entity_type: 'User',
            entity_id: data.id,
            new_data: { full_name: data.full_name, email: data.email, role: data.role }
        });

        return data;
    },

    async updateUser(id, updates) {
        // Build a clean update payload — only send fields the DB accepts
        const dbUpdates = {
            full_name: updates.name || updates.full_name,
            email: updates.email,
            role: updates.role,
            status: updates.status,
            permissions: updates.permissions
        };

        // Remove undefined keys
        Object.keys(dbUpdates).forEach(k => dbUpdates[k] === undefined && delete dbUpdates[k]);

        let { data, error } = await supabase
            .from('users')
            .update(dbUpdates)
            .eq('id', id)
            .select('*')
            .single();

        // Defensive: If the 'permissions' column is missing, retry without it
        if (error && error.message.includes("permissions") && error.message.includes("column")) {
            console.warn("Permissions column missing, retrying update without permissions.");
            const cleanedUpdates = { ...dbUpdates };
            delete cleanedUpdates.permissions;

            const retry = await supabase
                .from('users')
                .update(cleanedUpdates)
                .eq('id', id)
                .select('*')
                .single();

            data = retry.data;
            error = retry.error;
        }

        if (error) throw error;

        await auditService.logAction({
            business_id: data.business_id,
            action_type: 'USER_UPDATE',
            entity_type: 'User',
            entity_id: id,
            new_data: { full_name: data.full_name, role: data.role, status: data.status }
        });

        return data;
    },

    async deleteUser(id) {
        // Fetch for logging
        const { data: oldData } = await supabase.from('users').select('*').eq('id', id).single();

        const { error } = await supabase
            .from('users')
            .delete()
            .eq('id', id);
        if (error) throw error;

        if (oldData) {
            await auditService.logAction({
                business_id: oldData.business_id,
                action_type: 'USER_DELETE',
                entity_type: 'User',
                entity_id: id,
                old_data: { full_name: oldData.full_name, email: oldData.email }
            });
        }
        return true;
    }
};
