import { supabase } from '../supabaseClient';

export const collaborationService = {
    // Announcements
    async getAnnouncements(businessId) {
        const { data, error } = await supabase
            .from('announcements')
            .select(`
                *,
                users (
                    full_name,
                    role
                ),
                comments:announcement_comments (
                    *,
                    users (full_name)
                )
            `)
            .eq('business_id', businessId)
            .order('created_at', { ascending: false });

        if (error) throw error;
        return data || [];
    },

    async postAnnouncement(payload) {
        const { data, error } = await supabase
            .from('announcements')
            .insert([payload])
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    async deleteAnnouncement(annId) {
        const { error } = await supabase
            .from('announcements')
            .delete()
            .eq('id', annId);

        if (error) throw error;
    },

    async postComment(payload) {
        const { data, error } = await supabase
            .from('announcement_comments')
            .insert([payload])
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    // Staff Tasks
    async getTasks(businessId) {
        const { data, error } = await supabase
            .from('staff_tasks')
            .select(`
                *,
                creator:created_by (full_name),
                assignee:assigned_to (full_name)
            `)
            .eq('business_id', businessId)
            .order('created_at', { ascending: false });

        if (error) throw error;
        return data || [];
    },

    async createTask(payload) {
        const { data, error } = await supabase
            .from('staff_tasks')
            .insert([payload])
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    async updateTask(taskId, updates) {
        const { data, error } = await supabase
            .from('staff_tasks')
            .update(updates)
            .eq('id', taskId)
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    async deleteTask(taskId) {
        const { error } = await supabase
            .from('staff_tasks')
            .delete()
            .eq('id', taskId);

        if (error) throw error;
    }
};
