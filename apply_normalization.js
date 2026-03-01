
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = "https://fbfijagboxduuiodbxsg.supabase.co";
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZiZmlqYWdib3hkdXVpb2RieHNnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIyMDQ3MDksImV4cCI6MjA4Nzc4MDcwOX0.crcpEqEqFVVAV5tXRhLKZ8o8tmIzyLxRt7yRWKdgJFo";

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function normalizeRoles() {
    console.log('Normalizing roles...');

    // 1. Administrator -> admin
    const { error: err1 } = await supabase
        .from('users')
        .update({ role: 'admin' })
        .in('role', ['Administrator', 'admin']);
    if (err1) console.error('Error updating admins:', err1);

    // 2. Staff roles -> staff
    const { error: err2 } = await supabase
        .from('users')
        .update({ role: 'staff' })
        .in('role', ['Sales Manager', 'Inventory Staff', 'Staff Member', 'staff']);
    if (err2) console.error('Error updating staff:', err2);

    // 3. Owners -> owner
    const { error: err3 } = await supabase
        .from('users')
        .update({ role: 'owner' })
        .in('role', ['Business Owner', 'owner']);
    if (err3) console.error('Error updating owners:', err3);

    console.log('Normalization complete. Verifying...');

    const { data, error } = await supabase.from('users').select('email, role');
    if (error) {
        console.error('Final check error:', error);
    } else {
        console.table(data);
    }
}

normalizeRoles();
