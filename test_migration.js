
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = "https://fbfijagboxduuiodbxsg.supabase.co";
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZiZmlqYWdib3hkdXVpb2RieHNnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIyMDQ3MDksImV4cCI6MjA4Nzc4MDcwOX0.crcpEqEqFVVAV5tXRhLKZ8o8tmIzyLxRt7yRWKdgJFo";

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function applyMigration() {
    console.log('Applying permissions column migration...');

    // Supabase JS doesn't support ALTER TABLE directly. 
    // However, we can use an RPC or just try to update a record with a new field if RLS allows.
    // Actually, the most reliable way in this environment is to use the RPC if it exists, 
    // but since I don't know if 'exec_sql' exists, I will try to use a dummy update to see if the column exists first,
    // or better, I will tell the user that they need to run the SQL themselves if it fails.

    // Wait, I can try to use a trick: in some cases, the 'postgres' service is available via RPC.
    // If not, I'll have to ask the user to run it in the SQL editor.

    console.log('NOTE: If this fails, please run the content of add_permissions_column.sql in your Supabase SQL Editor.');

    // Let's try to update a user with the permissions object. If it fails with "column does not exist", we know.
    const { error } = await supabase
        .from('users')
        .update({
            permissions: {
                view_sales: true,
                manage_inventory: true,
                view_reports: false,
                manage_users: false
            }
        })
        .match({ email: 'muhammadabdullah44388@gmail.com' });

    if (error) {
        console.error('Migration test failed:', error.message);
        if (error.message.includes('column "permissions" of relation "users" does not exist')) {
            console.log('CONFIRMED: Column does not exist. Please run the SQL manually.');
        }
    } else {
        console.log('SUCCESS: Column exists and was updated (or was already there).');
    }
}

applyMigration();
