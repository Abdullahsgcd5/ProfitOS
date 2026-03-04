import { supabase } from '../supabaseClient';

export const auditService = {
    /**
     * Log a sensitive action to the audit_logs table.
     * @param {Object} logData - The data to log
     */
    async logAction({ business_id, action_type, entity_type, entity_id, old_data, new_data }) {
        try {
            const { data: { user } } = await supabase.auth.getUser();

            const { error } = await supabase
                .from('audit_logs')
                .insert([{
                    business_id,
                    user_id: user?.id,
                    action_type,
                    entity_type,
                    entity_id,
                    old_data,
                    new_data,
                    ip_address: null, // Would normally get this from a server-side proxy
                    user_agent: navigator.userAgent
                }]);

            if (error) console.error("Audit log failed:", error);
        } catch (err) {
            console.error("Critical error in audit logging:", err);
        }
    },

    /**
     * Fetch audit logs for a business.
     */
    async getLogs(businessId, filters = {}) {
        let query = supabase
            .from('audit_logs')
            .select(`
                *,
                users:user_id ( full_name, role )
            `)
            .eq('business_id', businessId)
            .order('created_at', { ascending: false });

        if (filters.action_type) query = query.eq('action_type', filters.action_type);
        if (filters.entity_type) query = query.eq('entity_type', filters.entity_type);
        if (filters.limit) query = query.limit(filters.limit);

        const { data, error } = await query;
        if (error) throw error;
        return data;
    }
};
