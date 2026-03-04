import { supabase } from '../supabaseClient';

export const hrService = {
    // Attendance
    async getCurrentAttendance(userId) {
        if (!userId) return null;
        const { data, error } = await supabase
            .from('attendance')
            .select('*')
            .eq('user_id', userId)
            .is('check_out', null)
            .order('check_in', { ascending: false })
            .limit(1)
            .maybeSingle();
        if (error) throw error;
        return data;
    },

    async clockIn(userId, businessId, notes = '', status = 'Present') {
        if (!userId || !businessId) throw new Error("User ID and Business ID are required");
        const { data, error } = await supabase
            .from('attendance')
            .insert([{ user_id: userId, business_id: businessId, notes, status, check_in: new Date().toISOString() }])
            .select('*')
            .single();
        if (error) throw error;
        return data;
    },

    async clockOut(attendanceId, notes = '') {
        if (!attendanceId) throw new Error("Attendance ID is required");
        const { data, error } = await supabase
            .from('attendance')
            .update({ check_out: new Date().toISOString(), notes })
            .eq('id', attendanceId)
            .select('*')
            .single();
        if (error) throw error;
        return data;
    },

    async getAttendanceLogs(businessId, filters = {}) {
        if (!businessId) return [];
        let query = supabase
            .from('attendance')
            .select(`
                *,
                users (
                    id,
                    full_name,
                    email
                )
            `)
            .eq('business_id', businessId)
            .order('check_in', { ascending: false });

        if (filters.userId) query = query.eq('user_id', filters.userId);

        const { data, error } = await query;
        if (error) throw error;
        return data || [];
    },

    // Payroll
    async getPayroll(businessId, monthYear) {
        if (!businessId) return [];
        let query = supabase
            .from('payroll')
            .select(`
                *,
                users (
                    id,
                    full_name,
                    email
                )
            `)
            .eq('business_id', businessId);

        if (monthYear) query = query.eq('month_year', monthYear);

        const { data, error } = await query;
        if (error) throw error;
        return data || [];
    },

    async generatePayrollForMonth(businessId, monthYear) {
        if (!businessId || !monthYear) throw new Error("Business ID and Month-Year are required");

        // 1. Get all staff users for this business
        const { data: users, error: userError } = await supabase
            .from('users')
            .select('id, full_name, base_salary')
            .eq('business_id', businessId);

        if (userError) throw userError;

        const payrollRecords = users.map(user => ({
            business_id: businessId,
            user_id: user.id,
            month_year: monthYear,
            base_salary: user.base_salary || 0,
            bonus: 0,
            deductions: 0,
            payment_status: 'Pending'
        }));

        const { data, error } = await supabase
            .from('payroll')
            .upsert(payrollRecords, { onConflict: 'user_id, month_year' })
            .select('*');

        if (error) throw error;
        return data;
    },

    async updatePayrollRecord(id, updates) {
        const { data, error } = await supabase
            .from('payroll')
            .update(updates)
            .eq('id', id)
            .select('*')
            .single();
        if (error) throw error;
        return data;
    }
};
