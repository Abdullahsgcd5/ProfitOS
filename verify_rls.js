import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function ensureUser(email) {
    const password = 'password123';
    // Attempt signup; if they exist, it might fail or just send an email depending on settings.
    await supabase.auth.signUp({ email, password });

    // Attempt login
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(`Could not login ${email}: ${error.message}`);
    return data;
}

async function verifyRLS() {
    console.log("=== Starting RLS Verification ===");
    try {
        // 1. Authenticate as Tech Solutions owner
        console.log("\n1. Logging in as Tech Solutions Owner (muhammadabdullah44388@gmail.com)...");
        await ensureUser('muhammadabdullah44388@gmail.com');
        console.log("✅ Logged in successfully.");

        // Check their products
        const { data: products1, error: pErr1 } = await supabase.from('products').select('*');
        if (pErr1) throw pErr1;
        console.log(`✅ Tech Solutions sees ${products1.length} products:`, products1.map(p => p.name).join(', '));

        // Sign out
        await supabase.auth.signOut();

        // 2. Authenticate as Global Traders owner
        console.log("\n2. Logging in as Global Traders Owner (usman@global.com)...");
        await ensureUser('usman@global.com');
        console.log("✅ Logged in successfully.");

        // Check their products
        const { data: products2, error: pErr2 } = await supabase.from('products').select('*');
        if (pErr2) throw pErr2;
        console.log(`✅ Global Traders sees ${products2.length} products:`, products2.map(p => p.name).join(', '));

        // Sign out
        await supabase.auth.signOut();

        // 3. Verify Isolation
        console.log("\n=== Isolation Check Result ===");
        const match = products1.some(p1 => products2.some(p2 => p2.name === p1.name));
        if (!match && products1.length > 0 && products2.length > 0) {
            console.log("🎉 SUCCESS: RLS is working. Businesses cannot see each other's data.");
        } else if (match) {
            console.log("❌ FAILURE: Business data represents leakage (Found matching products).");
        } else {
            console.log("⚠️ WARNING: Test inconclusive. Did you run the SQL script to insert dummy products?");
        }

    } catch (error) {
        console.error("Verification failed:", error);
    }
}

verifyRLS();
