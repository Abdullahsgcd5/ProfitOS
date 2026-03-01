import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function testFetch() {
    console.log("Logging in as muhammadabdullah... (This tests the Frontend context exactly)");
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: 'muhammadabdullah44388@gmail.com',
        password: 'password123'
    });

    if (authError) {
        console.error("Login Error:", authError.message);
        return;
    }

    console.log("Logged in! Session token:", authData.session.access_token.substring(0, 20) + '...');

    const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('email', 'muhammadabdullah44388@gmail.com')
        .single();

    if (error) {
        console.error("Fetch Error:", error);
    } else {
        console.log("Success! Fetched user:", data);
    }
}

testFetch();
