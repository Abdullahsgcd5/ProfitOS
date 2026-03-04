import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function testTaskCreate() {
    console.log("Logging in as muhammadabdullah...");
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: 'muhammadabdullah44388@gmail.com',
        password: 'password123'
    });

    if (authError) {
        console.error("Login Error:", authError.message);
        return;
    }

    console.log("Logged in Auth ID:", authData.user.id);

    // Get public user data
    const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('email', 'muhammadabdullah44388@gmail.com')
        .single();

    if (userError) {
        console.error("Failed to fetch public user:", userError.message);
        return;
    }

    console.log("Found Public User ID:", userData.id);
    console.log("Found Business ID:", userData.business_id);

    // Attempt to create a task
    console.log("Attempting to insert task into staff_tasks...");
    const newTask = {
        title: 'Diagnostic Test Task',
        description: 'Testing if RLS and foreign keys are working',
        priority: 'High',
        business_id: userData.business_id,
        created_by: userData.id
    };

    const { data, error } = await supabase
        .from('staff_tasks')
        .insert([newTask])
        .select()
        .single();

    if (error) {
        console.error("\n❌ TASK CREATION ERROR:");
        console.error(JSON.stringify(error, null, 2));
    } else {
        console.log("\n✅ TASK CREATED SUCCESSFULLY:");
        console.log(data);

        // Cleanup
        await supabase.from('staff_tasks').delete().eq('id', data.id);
    }
}

testTaskCreate();
