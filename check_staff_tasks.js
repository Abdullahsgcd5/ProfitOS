import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkStaffTasksTable() {
    console.log("Checking Staff Tasks table constraints...");

    // Attempt a dummy insert with invalid UUIDs to trigger a database error
    // This will reveal if RLS is blocking it or a foreign key constraint
    const payload = {
        business_id: "00000000-0000-0000-0000-000000000000",
        created_by: "00000000-0000-0000-0000-000000000000",
        title: "Test Task",
        description: "Testing",
        priority: "Medium",
    };

    const { data, error } = await supabase
        .from('staff_tasks')
        .insert([payload])
        .select('*');

    console.log("Error details:", JSON.stringify(error, null, 2));
}

checkStaffTasksTable();
