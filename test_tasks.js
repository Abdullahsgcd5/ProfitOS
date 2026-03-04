import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function testTasks() {
    console.log("Testing Task Creation...");

    // 1. Sign in
    const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
        email: 'test@example.com',
        password: 'password123'
    });

    if (authErr || !authData.user) {
        console.error("Auth Error:", authErr?.message);
        return;
    }

    const userId = authData.user.id;
    console.log("Logged in Auth UUID:", userId);

    // 2. Get user's business_id and public user ID from users table
    const { data: userData, error: userErr } = await supabase
        .from('users')
        .select('id, business_id')
        .eq('email', 'test@example.com')
        .single();

    if (userErr || !userData) {
        console.error("User fetch error:", userErr?.message);
        return;
    }

    const publicUserId = userData.id;
    const businessId = userData.business_id;

    console.log("Public User UUID:", publicUserId);
    console.log("Business ID:", businessId);

    console.log("\nAttempt 1: Insert using Auth UUID (user.id)...");
    const { data: data1, error: error1 } = await supabase
        .from('tasks')
        .insert([{
            business_id: businessId,
            title: 'Test Task Auth',
            description: 'Testing',
            priority: 'Medium',
            created_by: userId
        }])
        .select('*');

    console.log("Result 1 Error:", error1 ? error1.message : "Success!");

    console.log("\nAttempt 2: Insert using Public UUID (userData.id)...");
    const { data: data2, error: error2 } = await supabase
        .from('tasks')
        .insert([{
            business_id: businessId,
            title: 'Test Task Public',
            description: 'Testing',
            priority: 'Medium',
            created_by: publicUserId
        }])
        .select('*');

    console.log("Result 2 Error:", error2 ? error2.message : "Success!");

    // Clean up
    if (data1) await supabase.from('tasks').delete().eq('id', data1[0].id);
    if (data2) await supabase.from('tasks').delete().eq('id', data2[0].id);
}

testTasks();
