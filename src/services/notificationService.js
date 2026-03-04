import { supabase } from '../supabaseClient';

export const notificationService = {
    async getNotifications(businessId) {
        if (!businessId) throw new Error("Business ID is required");
        const { data, error } = await supabase
            .from('notifications')
            .select('*')
            .eq('business_id', businessId)
            .order('created_at', { ascending: false });

        if (error) {
            console.error("Error fetching notifications:", error);
            throw error;
        }
        return data || [];
    },

    async createNotification(notificationObj) {
        const { business_id, title, message, type } = notificationObj;
        if (!business_id) throw new Error("Business ID is required to create a notification");

        const { data, error } = await supabase
            .from('notifications')
            .insert([{ business_id, title, message, type: type || 'info' }])
            .select();

        if (error) {
            console.error("Error creating notification:", error);
            throw error;
        }
        return data?.[0];
    },

    async markAsRead(notificationId) {
        const { error } = await supabase
            .from('notifications')
            .update({ is_read: true })
            .eq('id', notificationId);

        if (error) {
            console.error("Error marking notification as read:", error);
            throw error;
        }
    },

    async markAllAsRead(businessId) {
        const { error } = await supabase
            .from('notifications')
            .update({ is_read: true })
            .eq('business_id', businessId)
            .eq('is_read', false);

        if (error) {
            console.error("Error marking all notifications as read:", error);
            throw error;
        }
    },

    async deleteNotification(notificationId) {
        const { error } = await supabase
            .from('notifications')
            .delete()
            .eq('id', notificationId);

        if (error) {
            console.error("Error deleting notification:", error);
            throw error;
        }
    },

    async requestPermission() {
        if (!('Notification' in window)) return false;
        const permission = await Notification.requestPermission();
        return permission === 'granted';
    },

    async showLocalNotification(title, body, url = '/') {
        if (!('Notification' in window) || Notification.permission !== 'granted') return;

        // Try using the service worker registration for better mobile support
        if ('serviceWorker' in navigator) {
            const reg = await navigator.serviceWorker.ready;
            reg.showNotification(title, {
                body,
                icon: '/logo192.png',
                badge: '/logo192.png',
                data: { url }
            });
        } else {
            new Notification(title, { body, icon: '/logo192.png' });
        }
    }
};
