import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from './supabaseClient';

const AuthContext = createContext({});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [session, setSession] = useState(null);
    const [userRole, setUserRole] = useState(null);
    const [userData, setUserData] = useState(null);
    const [businessId, setBusinessId] = useState(null);
    const [language, setLanguage] = useState('en');
    const [currency, setCurrency] = useState('PKR');
    const [loading, setLoading] = useState(true);

    const normalizeRole = (role) => {
        if (!role) return 'staff';
        const lowerRole = role.toLowerCase();
        if (lowerRole.includes('admin') || lowerRole.includes('owner')) return lowerRole.includes('owner') ? 'owner' : 'admin';
        if (lowerRole.includes('staff') || lowerRole.includes('manager')) return 'staff';
        return role; // return as is if no match, though standard is preferred
    };

    const loadUserRole = async (sessionUser) => {
        if (!sessionUser) {
            setUserData(null);
            setUserRole(null);
            setBusinessId(null);
            setLanguage('en');
            setCurrency('PKR');
            setLoading(false);
            return;
        }

        try {
            const { data, error } = await supabase
                .from('users')
                .select('*')
                .eq('email', sessionUser.email)
                .maybeSingle();

            if (error) {
                console.error("Error fetching user data:", error.message);
            } else if (data) {
                setUserData(data);
                setUserRole(normalizeRole(data.role));
                setBusinessId(data.business_id);
                setLanguage(data.language);
                setCurrency(data.currency);
            } else {
                console.warn(`No user profile found in public.users for email: ${sessionUser.email}. RLS or Insert may have failed.`);
                // Fallback for development to prevent empty sidebar
                setUserRole('owner');
            }
        } catch (err) {
            console.error("Exception fetching user data:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        // Get current session on mount
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            setUser(session?.user ?? null);
            if (session?.user) {
                loadUserRole(session.user);
            } else {
                setLoading(false);
            }
        });

        // Listen for auth state changes (login, logout, token refresh)
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (_event, session) => {
                setSession(session);
                setUser(session?.user ?? null);
                setLoading(true); // set loading true before fetching role
                loadUserRole(session?.user ?? null);
            }
        );

        return () => subscription.unsubscribe();
    }, []);

    // ── Sign Up with email & password ─────────────────────────────────────────
    const signUp = (data) => supabase.auth.signUp(data);

    // ── Sign In with email & password ─────────────────────────────────────────
    const signIn = (data) => supabase.auth.signInWithPassword(data);

    // ── Sign Out ──────────────────────────────────────────────────────────────
    const signOut = () => supabase.auth.signOut();

    // ── Permissions Helper ────────────────────────────────────────────────────
    const hasPermission = (permissionKey, allowedRoles = []) => {
        if (!userRole) return false;
        if (userRole === 'owner') return true;

        const permissions = userData?.permissions || {};
        if (permissions[permissionKey] !== undefined) {
            return permissions[permissionKey];
        }

        return allowedRoles.includes(userRole);
    };

    const value = {
        session,
        user,
        userRole,
        userData,
        businessId,
        language,
        currency,
        loading,
        signUp,
        signIn,
        signOut,
        hasPermission,
    };

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    );
};
