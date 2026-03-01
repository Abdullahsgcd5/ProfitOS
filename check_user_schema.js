
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = "https://fbfijagboxduuiodbxsg.supabase.co";
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZiZmlqYWdib3hkdXVpb2RieHNnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIyMDQ3MDksImV4cCI6MjA4Nzc4MDcwOX0.crcpEqEqFVVAV5tXRhLKZ8o8tmIzyLxRt7yRWKdgJFo";

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function checkUserSchema() {
    console.log('Checking users table columns...');
    const { data, error } = await supabase.from('users').select('*').limit(1);
    if (error) {
        console.error('Error:', error);
    } else {
        console.log('User Columns:', Object.keys(data[0] || {}));
    }
}

checkUserSchema();
