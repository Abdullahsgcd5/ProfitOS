import { supabase } from '../supabaseClient';

export const poService = {
    async getPurchaseOrders(businessId) {
        if (!businessId) return [];
        const { data, error } = await supabase
            .from('purchase_orders')
            .select(`
                *,
                suppliers (
                    name
                )
            `)
            .eq('business_id', businessId)
            .order('created_at', { ascending: false });
        if (error) throw error;
        return data || [];
    },

    async createPurchaseOrder(poData, businessId) {
        if (!businessId) throw new Error("Business ID is required");
        const { data, error } = await supabase
            .from('purchase_orders')
            .insert([{ ...poData, business_id: businessId }])
            .select('*')
            .single();
        if (error) throw error;
        return data;
    },

    async updatePOStatus(id, status, items = []) {
        const updates = { status };
        if (status === 'Received') {
            updates.received_at = new Date().toISOString();
        }

        const { data, error } = await supabase
            .from('purchase_orders')
            .update(updates)
            .eq('id', id)
            .select('*')
            .single();

        if (error) throw error;

        // If received, update stock in inventory
        if (status === 'Received' && items.length > 0) {
            for (const item of items) {
                if (item.product_id) {
                    // Fetch current stock
                    const { data: product } = await supabase
                        .from('products')
                        .select('stock')
                        .eq('id', item.product_id)
                        .single();

                    if (product) {
                        const newStock = (product.stock || 0) + Number(item.qty);
                        await supabase
                            .from('products')
                            .update({ stock: newStock })
                            .eq('id', item.product_id);
                    }
                }
            }
        }

        return data;
    },

    async deletePO(id) {
        const { error } = await supabase
            .from('purchase_orders')
            .delete()
            .eq('id', id);
        if (error) throw error;
        return true;
    }
};
