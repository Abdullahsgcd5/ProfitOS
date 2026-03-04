import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function checkAttendanceTable() {
    console.log("Checking Attendance table columns...");

    // Attempt a dummy insert with an invalid UUID just to get the schema error
    const { data, error } = await supabase
        .from('attendance')
        .insert([{
            user_id: "00000000-0000-0000-0000-000000000000",
            business_id: "00000000-0000-0000-0000-000000000000",
            notes: "Test",
            status: "Present",
            check_in: new Date().toISOString()
        }])
        .select('*');

    console.log("Error details:", JSON.stringify(error, null, 2));
}

checkAttendanceTable();
