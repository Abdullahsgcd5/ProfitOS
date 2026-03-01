import dotenv from 'dotenv';
dotenv.config();
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function checkSalesTable() {
    console.log("Attempting to insert sale with tax fields...");
    const { data, error } = await supabase
        .from('sales')
        .insert([{
            business_id: '123e4567-e89b-12d3-a456-426614174000',
            customer_name: 'Test',
            total_amount: 100,
            paid_amount: 100,
            tax_amount: 0,
            tax_rate: 0,
            status: 'Paid',
            items: '[]'
        }]);

    console.log('API Error:', error ? error.message : 'No error (insert succeeded?!)');
    console.log('API Hint:', error ? error.hint : '');
    console.log('API Details:', error ? error.details : '');
}

checkSalesTable();
