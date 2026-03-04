import { supabase } from '../supabaseClient';

export const dataWizardService = {
    // Utility to parse CSV string to JSON
    // Utility to parse CSV string to JSON (handles quoted values with commas)
    parseCSV(csvText) {
        const lines = csvText.split(/\r?\n/);
        if (lines.length < 2) return [];

        const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
        const results = [];

        for (let i = 1; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;

            // Robust CSV split that respects quotes
            const values = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g);
            if (!values) continue;

            const cleanedValues = values.map(v => v.replace(/^"|"$/g, '').trim());
            const obj = {};
            headers.forEach((header, index) => {
                obj[header] = cleanedValues[index];
            });
            results.push(obj);
        }
        return results;
    },

    // Utility to convert JSON to CSV string and download
    exportToCSV(data, fileName) {
        if (!data || !data.length) return;

        const headers = Object.keys(data[0]);
        const csvRows = [
            headers.join(','),
            ...data.map(row =>
                headers.map(fieldName => {
                    const value = row[fieldName] || '';
                    // Escape commas and quotes
                    const escaped = ('' + value).replace(/"/g, '""');
                    return `"${escaped}"`;
                }).join(',')
            )
        ];

        const csvContent = csvRows.join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `${fileName}_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    },

    // Entity-specific bulk operations
    async importProducts(businessId, products) {
        const payload = products.map(p => ({
            business_id: businessId,
            name: p.name,
            sku: p.sku || `SKU-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
            category: p.category || 'General',
            purchase_price: Number(p.purchase_price || p.buying_price) || 0,
            sale_price: Number(p.sale_price || p.selling_price) || 0,
            stock: Number(p.stock || p.stock_quantity) || 0,
            min_stock_level: Number(p.min_stock_level) || 5,
            unit: p.unit || 'pcs'
        }));

        const { data, error } = await supabase
            .from('products')
            .upsert(payload, { onConflict: 'business_id, sku' })
            .select();

        if (error) throw error;
        return data;
    },

    async importCustomers(businessId, customers) {
        const payload = customers.map(c => ({
            business_id: businessId,
            name: c.name,
            phone: c.phone || '',
            email: c.email || '',
            address: c.address || '',
            loyalty_points: Number(c.loyalty_points) || 0,
            total_spent: Number(c.total_spent) || 0
        }));

        const { data, error } = await supabase
            .from('customers')
            .upsert(payload, { onConflict: 'business_id, phone' })
            .select();

        if (error) throw error;
        return data;
    },

    async importSuppliers(businessId, suppliers) {
        const payload = suppliers.map(s => ({
            business_id: businessId,
            name: s.name,
            contact_person: s.contact_person || '',
            phone: s.phone || '',
            email: s.email || '',
            address: s.address || '',
            category: s.category || 'General'
        }));

        const { data, error } = await supabase
            .from('suppliers')
            .upsert(payload, { onConflict: 'business_id, phone' })
            .select();

        if (error) throw error;
        return data;
    },

    async getTableData(tableName, businessId) {
        const { data, error } = await supabase
            .from(tableName)
            .select('*')
            .eq('business_id', businessId);

        if (error) throw error;
        return data;
    }
};
