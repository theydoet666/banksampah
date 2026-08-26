import { createContext, useState, useContext, useCallback, useEffect } from 'react';
import { supabase } from '../services/supabaseClient.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async (authUser) => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*, units(nama_unit)')
        .eq('id', authUser.id)
        .single();
        
      if (error) throw error;
      
      setUserState({
        ...authUser,
        ...data,
        unit_name: data.units?.nama_unit
      });
    } catch (error) {
      console.error('Error fetching user profile:', error);
      setUserState(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Cek session saat ini
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        fetchProfile(session.user);
      } else {
        setLoading(false);
      }
    });

    // Listen untuk perubahan auth
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session) {
          fetchProfile(session.user);
        } else {
          setUserState(null);
          setLoading(false);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [fetchProfile]);

  const login = useCallback(async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    
    if (error) throw new Error(error.message);

    if (data?.user) {
      await fetchProfile(data.user);
    }

    return data;
  }, [fetchProfile]);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setUserState(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      await fetchProfile(session.user);
    }
  }, [fetchProfile]);

  const updateUserPassword = useCallback(async (newPassword) => {
    // 1. Update password in Supabase Auth
    const { data, error } = await supabase.auth.updateUser({
      password: newPassword,
    });
    if (error) throw new Error(error.message);

    // 2. Update status must_change_password & timestamp in public.users
    if (data?.user?.id) {
      const { error: dbError } = await supabase
        .from('users')
        .update({
          must_change_password: false,
          password_changed_at: new Date().toISOString(),
        })
        .eq('id', data.user.id);
      
      if (dbError) {
        console.warn('Could not update must_change_password flag in users table:', dbError);
      }
      
      await fetchProfile(data.user);
    }

    return data;
  }, [fetchProfile]);

  const value = {
    user,
    login,
    logout,
    updateUserPassword,
    refreshProfile,
    loading,
    isAuthenticated: !!user,
    isSuperAdmin: user?.role === 'super_admin',
    isPetugas: user?.role === 'petugas',
    isOperator: user?.role === 'operator',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
