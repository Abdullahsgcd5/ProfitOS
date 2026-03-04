import { supabase } from '../supabaseClient';
import { auditService } from './auditService';

export const salesService = {
    async getSales(businessId) {
        if (!businessId) return [];
        const { data, error } = await supabase
            .from('sales')
            .select('*')
            .eq('business_id', businessId)
            .order('created_at', { ascending: false });
        if (error) throw error;
        return data || [];
    },

    async createSale(saleData, businessId) {
        if (!businessId) throw new Error("Business ID is required");

        const saleWithTenant = {
            ...saleData,
            business_id: businessId
        };

        const { data, error } = await supabase
            .from('sales')
            .insert([saleWithTenant])
            .select('*')
            .single();
        if (error) throw error;

        // Log the action
        await auditService.logAction({
            business_id: businessId,
            action_type: 'SALE_CREATE',
            entity_type: 'Sale',
            entity_id: data.id,
            new_data: data
        });

        // Deduct stock from inventory
        try {
            const items = JSON.parse(data.items || '[]');
            for (const item of items) {
                if (item.id && item.qty) {
                    // Fetch current stock
                    const { data: product } = await supabase
                        .from('products')
                        .select('stock')
                        .eq('id', item.id)
                        .single();

                    if (product) {
                        const newStock = Math.max(0, (product.stock || 0) - Number(item.qty));
                        const minStock = product.min_stock_level || 5;

                        await supabase
                            .from('products')
                            .update({ stock: newStock })
                            .eq('id', item.id);

                        // Trigger Automation: Low Stock Alert & Auto-Draft PO
                        if (newStock <= minStock) {
                            // 1. Create Notification
                            const { notificationService } = await import('./notificationService');
                            await notificationService.createNotification({
                                business_id: businessId,
                                title: 'Low Stock Alert',
                                message: `Product "${item.name}" is low on stock (${newStock} left).`,
                                type: 'warning'
                            });
                            await notificationService.showLocalNotification(
                                'Low Stock Alert',
                                `"${item.name}" has only ${newStock} left.`,
                                '/inventory'
                            );

                            // 2. Auto-Draft Purchase Order (if supplier exists)
                            if (product.supplier_id) {
                                const { poService } = await import('./poService');
                                // Check if an open PO already exists for this supplier
                                const { data: existingPO } = await supabase
                                    .from('purchase_orders')
                                    .select('id')
                                    .eq('business_id', businessId)
                                    .eq('supplier_id', product.supplier_id)
                                    .eq('status', 'Draft')
                                    .limit(1);

                                if (!existingPO || existingPO.length === 0) {
                                    await poService.createPurchaseOrder({
                                        supplier_id: product.supplier_id,
                                        items: JSON.stringify([{
                                            product_id: item.id,
                                            name: item.name,
                                            qty: 50, // Default restock qty
                                            price: product.purchase_price || 0
                                        }]),
                                        status: 'Draft',
                                        total_amount: (product.purchase_price || 0) * 50
                                    }, businessId);
                                }
                            }
                        }
                    }
                }
            }
        } catch (err) {
            console.error('Failed to process stock automation:', err);
        }

        return data;
    },

    async deleteSale(id) {
        // Fetch data first for logging
        const { data: oldData } = await supabase.from('sales').select('*').eq('id', id).single();

        const { error } = await supabase
            .from('sales')
            .delete()
            .eq('id', id);
        if (error) throw error;

        if (oldData) {
            await auditService.logAction({
                business_id: oldData.business_id,
                action_type: 'SALE_DELETE',
                entity_type: 'Sale',
                entity_id: id,
                old_data: oldData
            });
        }
        return true;
    }
};
