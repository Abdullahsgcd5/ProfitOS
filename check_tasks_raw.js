import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function checkTasksRaw() {
    console.log("Fetching all tasks to see if any got inserted silently:");
    const { data: allTasks, error: err1 } = await supabase.from('staff_tasks').select('*');
    if (err1) {
        console.log("Read error (RLS):", err1.message);
    } else {
        console.log(`Total tasks found: ${allTasks.length}`);
        if (allTasks.length > 0) console.log(allTasks);
    }

    console.log("\nAttempting Anonymous Insert to catch exact schema constraint:");
    const { data, error } = await supabase
        .from('staff_tasks')
        .insert([{
            business_id: "00000000-0000-0000-0000-000000000000",
            created_by: "00000000-0000-0000-0000-000000000000",
            title: "Anon Test",
            description: "Desc",
            priority: "Medium"
        }])
        .select();

    if (error) {
        console.error("Insert Error:");
        console.error(JSON.stringify(error, null, 2));
    }
}

checkTasksRaw();
