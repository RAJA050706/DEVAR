import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { supabase, isDemoMode } from '../lib/supabase';

interface AuthContextType {
    user: User | null;
    session: Session | null;
    loading: boolean;
    signIn: (email: string, password: string) => Promise<{ error: any }>;
    signUp: (email: string, password: string, fullName: string) => Promise<{ error: any }>;
    signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [session, setSession] = useState<Session | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (isDemoMode) {
            const mockUser = localStorage.getItem('demo_user');
            if (mockUser) {
                const userData = JSON.parse(mockUser);
                setUser(userData);
                setSession({ user: userData } as Session);
            }
            setLoading(false);
            return;
        }

        if (!supabase) {
            setLoading(false);
            return;
        }

        // Check active sessions and sets the user
        supabase.auth.getSession().then(({ data: { session } }: { data: { session: Session | null } }) => {
            setSession(session);
            setUser(session?.user ?? null);
            setLoading(false);
        });

        // Listen for changes on auth state (logged in, signed out, etc.)
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event: any, session: Session | null) => {
            setSession(session);
            setUser(session?.user ?? null);
            setLoading(false);
        });

        return () => subscription.unsubscribe();
    }, []);

    const signIn = async (email: string, password: string) => {
        if (isDemoMode) {
            const userData = { id: 'demo-user-id', email, user_metadata: { full_name: 'Demo User' } } as unknown as User;
            setUser(userData);
            setSession({ user: userData } as Session);
            localStorage.setItem('demo_user', JSON.stringify(userData));
            return { error: null };
        }
        return await supabase.auth.signInWithPassword({ email, password });
    };

    const signUp = async (email: string, password: string, fullName: string) => {
        if (isDemoMode) {
            const userData = { id: 'demo-user-id', email, user_metadata: { full_name: fullName } } as unknown as User;
            setUser(userData);
            setSession({ user: userData } as Session);
            localStorage.setItem('demo_user', JSON.stringify(userData));
            return { error: null };
        }
        return await supabase.auth.signUp({
            email,
            password,
            options: { data: { full_name: fullName } }
        });
    };

    const signOut = async () => {
        if (isDemoMode) {
            setUser(null);
            setSession(null);
            localStorage.removeItem('demo_user');
            return;
        }
        if (supabase) await supabase.auth.signOut();
    };

    return (
        <AuthContext.Provider value={{ user, session, loading, signIn, signUp, signOut }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
