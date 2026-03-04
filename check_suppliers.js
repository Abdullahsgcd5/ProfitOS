import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://fbfijagboxduuiodbxsg.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZiZmlqYWdib3hkdXVpb2RieHNnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIyMDQ3MDksImV4cCI6MjA4Nzc4MDcwOX0.crcpEqEqFVVAV5tXRhLKZ8o8tmIzyLxRt7yRWKdgJFo';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkTable() {
    const { data, error } = await supabase
        .from('suppliers')
        .select('*')
        .limit(1);

    if (error) {
        console.error("Table check error:", error.message);
    } else {
        console.log("Table exists! Data:", data);
    }
}

checkTable();
