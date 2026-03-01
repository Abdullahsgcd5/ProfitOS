import { createClient } from '@supabase/supabase-js';

const supabaseUrl = "https://fbfijagboxduuiodbxsg.supabase.co";
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZiZmlqYWdib3hkdXVpb2RieHNnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIyMDQ3MDksImV4cCI6MjA4Nzc4MDcwOX0.crcpEqEqFVVAV5tXRhLKZ8o8tmIzyLxRt7yRWKdgJFo";

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function checkCustomers() {
    console.log('Checking if customers table exists...');
    const { data, error } = await supabase.from('customers').select('*').limit(1);
    if (error) {
        console.error('Error fetching customers:', error.message);
    } else {
        console.log('Customers table exists! Columns:', data.length > 0 ? Object.keys(data[0]) : 'Table is empty, but it exists.');
    }
}

checkCustomers();
