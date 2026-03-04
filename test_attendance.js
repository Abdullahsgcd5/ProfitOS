import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function testAttendance() {
    console.log("Testing Attendance Clock In...");

    // 1. Login to get a valid token
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: 'test@example.com',
        password: 'password123'
    });

    if (authError || !authData.user) {
        console.error("Auth failed:", authError?.message);
        return;
    }

    console.log("Logged in successfully as:", authData.user.email);
    const userId = authData.user.id;

    // 2. Get business ID
    const { data: userData, error: userError } = await supabase
        .from('users')
        .select('business_id, role')
        .eq('id', userId)
        .single();

    if (userError || !userData) {
        console.error("Could not fetch user details:", userError?.message);
        return;
    }

    const businessId = userData.business_id;
    console.log("Business ID found:", businessId);

    // 3. Attempt to clock in (insert into attendance)
    const payload = {
        user_id: userId,
        business_id: businessId,
        notes: "Test clock in",
        status: "Present",
        check_in: new Date().toISOString()
    };

    console.log("Attempting to insert attendance record:", payload);
    const { data, error } = await supabase
        .from('attendance')
        .insert([payload])
        .select('*')
        .single();

    if (error) {
        console.error("\n❌ Insert Failed! Supabase Error:");
        console.error(JSON.stringify(error, null, 2));
    } else {
        console.log("\n✅ Insert Successful!");
        console.log(data);
    }
}

testAttendance();
