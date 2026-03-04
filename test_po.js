import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function testPO() {
    // 1. Sign in as test user
    const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
        email: 'test@example.com',
        password: 'password123'
    });
    if (authErr) {
        console.error("Auth Error:", authErr);
        return;
    }

    // 2. Get user's business_id
    const { data: userData, error: userErr } = await supabase
        .from('users')
        .select('business_id')
        .eq('id', authData.user.id)
        .single();

    if (userErr) {
        console.error("User fetch error:", userErr);
        return;
    }

    const businessId = userData.business_id;
    console.log("Business ID:", businessId);

    // 3. Get a random supplier
    const { data: suppliers } = await supabase.from('suppliers').select('id').limit(1);
    let supplierId = suppliers && suppliers.length > 0 ? suppliers[0].id : null;

    if (!supplierId) {
        // Just create a dummy one for the test
        const { data: newSupp } = await supabase.from('suppliers').insert([{ business_id: businessId, name: 'Test Supplier' }]).select('id').single();
        supplierId = newSupp ? newSupp.id : null;
    }

    console.log("Using Supplier:", supplierId);

    if (!supplierId) {
        console.log("Could not get a supplier ID, RLS on suppliers might still be failing.");
    }

    // 4. Try to add a PO
    const { data, error } = await supabase
        .from('purchase_orders')
        .insert([{
            business_id: businessId,
            supplier_id: supplierId,
            items: [{ product_id: '123', qty: 1, unit_cost: 100 }],
            status: 'Draft',
            total_amount: 100
        }])
        .select('*')
        .single();

    if (error) {
        console.error("PO Insert Error:", error);
    } else {
        console.log("PO Inserted successfully:", data);

        // clean up
        await supabase.from('purchase_orders').delete().eq('id', data.id);
    }
}

testPO();
