import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function test() {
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

    // 3. Try to add a supplier
    const { data, error } = await supabase
        .from('suppliers')
        .insert([{
            business_id: businessId,
            name: "Test Supplier",
            contact_person: "John Doe"
        }])
        .select('*')
        .single();

    if (error) {
        console.error("Insert Error:", error);
    } else {
        console.log("Inserted successfully:", data);

        // clean up
        await supabase.from('suppliers').delete().eq('id', data.id);
    }

    // Also check getSuppliers
    const { data: listData, error: listError } = await supabase
        .from('suppliers')
        .select('*')
        .eq('business_id', businessId);

    if (listError) console.error("List Error:", listError);
    else console.log("List:", listData);
}

test();
