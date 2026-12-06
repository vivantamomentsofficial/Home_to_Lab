import React, { createContext, useContext, useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { readRecoveryCallback } from '../utils/passwordRecovery';

const AuthContext = createContext({
  user: null,
  session: null,
  loading: true,
  supabase: null,
  config: null,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  deleteOwnAccount: async () => {},
  resetConfig: () => {},
  saveWizardConfig: () => {}
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [supabase, setSupabase] = useState(null);
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [recoveryStatus, setRecoveryStatus] = useState(() =>
    typeof window === 'undefined' ? null : readRecoveryCallback(window.location)
  );

  // Helper to ensure Supabase client is ALWAYS available even if called before state update
  const getOrInitSupabase = () => {
    if (supabase) return supabase;

    const DEFAULT_SUPABASE_URL = 'https://gxccllaqtdiuvnrialta.supabase.co';
    const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_RX7bF4fL5BYUdwUx3vGl3Q_xSe5A-ny';

    let url = config?.supabaseUrl || import.meta.env.VITE_SUPABASE_URL || localStorage.getItem('CLOUDVAULT_SUPABASE_URL') || DEFAULT_SUPABASE_URL;
    let key = config?.supabaseAnonKey || import.meta.env.VITE_SUPABASE_ANON_KEY || localStorage.getItem('CLOUDVAULT_SUPABASE_ANON_KEY') || DEFAULT_SUPABASE_ANON_KEY;

    const isSessionOnly = sessionStorage.getItem('CLOUDVAULT_SESSION_PERSIST') === 'session_only';
    const clientOptions = {
      auth: {
        persistSession: true,
        storage: isSessionOnly ? window.sessionStorage : window.localStorage,
      },
    };

    try {
      const client = createClient(url, key, clientOptions);
      setSupabase(client);
      return client;
    } catch (err) {
      console.error('Failed to create dynamic Supabase client:', err);
      throw new Error('Supabase client failed to initialize. Please check network connection or environment configuration.');
    }
  };

  // 1. Fetch Supabase configuration on mount
  useEffect(() => {
    let cancelled = false;
    let subscription = null;

    const fetchConfigAndInit = async () => {
      const DEFAULT_SUPABASE_URL = 'https://gxccllaqtdiuvnrialta.supabase.co';
      const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_RX7bF4fL5BYUdwUx3vGl3Q_xSe5A-ny';

      let url = import.meta.env.VITE_SUPABASE_URL || localStorage.getItem('CLOUDVAULT_SUPABASE_URL');
      let key = import.meta.env.VITE_SUPABASE_ANON_KEY || localStorage.getItem('CLOUDVAULT_SUPABASE_ANON_KEY');

      // If not in localStorage or env, try retrieving from the Node.js backend proxy
      if (!url || !key) {
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 5000);
        try {
          // Point to local Express backend during dev or relative route in prod
          const apiUrl = import.meta.env.VITE_API_URL || '';
          const res = await fetch(`${apiUrl}/api/config`, { signal: controller.signal });
          if (res.ok) {
            const data = await res.json();
            if (data.supabaseUrl && data.supabaseAnonKey) {
              url = data.supabaseUrl;
              key = data.supabaseAnonKey;
            }
          }
        } catch (err) {
          console.warn('Backend configuration retrieval not available:', err);
        } finally {
          window.clearTimeout(timeoutId);
        }
      }

      // Default fallback so setup wizard never interrupts normal users/visitors
      if (!url || !key) {
        url = DEFAULT_SUPABASE_URL;
        key = DEFAULT_SUPABASE_ANON_KEY;
      }

      try {
        if (cancelled) return;
        const isSessionOnly = sessionStorage.getItem('CLOUDVAULT_SESSION_PERSIST') === 'session_only';
        const clientOptions = {
          auth: {
            persistSession: true,
            storage: isSessionOnly ? window.sessionStorage : window.localStorage,
          },
        };
        const client = createClient(url, key, clientOptions);
        if (cancelled) return;
        setSupabase(client);
        setConfig({ supabaseUrl: url, supabaseAnonKey: key });

        // Listen for Auth changes
        const { data: { subscription: authSubscription } } = client.auth.onAuthStateChange(async (event, newSession) => {
          if (cancelled) return;
          setSession(newSession);
          setUser(newSession?.user || null);

          if (event === 'PASSWORD_RECOVERY' && newSession) {
            setRecoveryStatus((status) => status === 'pending' ? 'ready' : status);
          }
          if (event === 'SIGNED_OUT') {
            setRecoveryStatus((status) => status === 'ready' ? null : status);
          }

          const apiUrl = import.meta.env.VITE_API_URL || '';

          // Sync httpOnly cookies on SIGNED_IN or TOKEN_REFRESHED
          if (newSession?.access_token && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED')) {
            try {
              await fetch(`${apiUrl}/api/auth/set-cookie`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                  access_token: newSession.access_token,
                  refresh_token: newSession.refresh_token
                })
              });
            } catch (cErr) {
              console.warn('Failed to sync httpOnly session cookie:', cErr);
            }
          }

          // Clear httpOnly cookies on SIGNED_OUT
          if (event === 'SIGNED_OUT') {
            try {
              await fetch(`${apiUrl}/api/auth/clear-cookie`, {
                method: 'POST',
                credentials: 'include'
              });
            } catch (cErr) {
              console.warn('Failed to clear httpOnly session cookie:', cErr);
            }
          }

          // Sync login logs if user signs in and is not anonymous (accurate client IP capture)
          const isAnonymous = newSession && newSession.user && newSession.user.is_anonymous;
          if (event === 'SIGNED_IN' && !isAnonymous && newSession?.user) {
            try {
              // 1. Obtain accurate public IP from verified IP service
              let publicIp = null;
              try {
                const ipRes = await fetch('https://api.ipify.org?format=json', { signal: AbortSignal.timeout(3000) });
                if (ipRes.ok) {
                  const ipData = await ipRes.json();
                  publicIp = ipData.ip;
                }
              } catch (ipErr) {
                console.warn('Direct ipify lookup bypassed:', ipErr.message);
              }

              // 2. Notify backend endpoint with public IP
              let backendLogged = false;
              try {
                const logRes = await fetch(`${apiUrl}/api/auth/log-login`, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${newSession.access_token}`
                  },
                  credentials: 'include',
                  body: JSON.stringify({ public_ip: publicIp })
                });
                if (logRes.ok) backendLogged = true;
              } catch {}

              // 3. Direct Supabase insertion fallback if backend was offline or failed
              if (!backendLogged) {
                try {
                  await client.from('login_logs').insert({
                    user_id: newSession.user.id,
                    email: newSession.user.email || 'guest@cloudvault.local',
                    login_time: new Date().toISOString(),
                    ip_address: publicIp || 'Unknown',
                    user_agent: navigator.userAgent || 'Unknown'
                  });
                } catch {}
              }

              // 4. Update profile with last known login IP
              if (publicIp) {
                try {
                  await client.from('profiles').update({
                    last_login_ip: publicIp
                  }).eq('id', newSession.user.id);
                } catch {}
              }
            } catch (err) {
              console.error('Failed to log login action:', err);
            }
          }
        });

        subscription = authSubscription;
        const { error: initializationError } = await client.auth.initialize();
        if (cancelled) return;
        const { data: sessionData } = await client.auth.getSession();
        if (cancelled) return;
        setSession(sessionData?.session || null);
        setUser(sessionData?.session?.user || null);
        if (initializationError || !sessionData?.session) {
          setRecoveryStatus((status) => status === 'pending' ? 'invalid' : status);
        }
      } catch (err) {
        console.error('Supabase initialization failed:', err);
        if (!cancelled) {
          setRecoveryStatus((status) => status === 'pending' ? 'invalid' : status);
          setNeedsSetup(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchConfigAndInit();

    return () => {
      cancelled = true;
      subscription?.unsubscribe();
    };
  }, []);

  // Login handler
  const login = async (email, password, captchaToken, rememberMe) => {
    const activeClient = getOrInitSupabase();

    if (!rememberMe) {
      sessionStorage.setItem('CLOUDVAULT_SESSION_PERSIST', 'session_only');
    } else {
      sessionStorage.removeItem('CLOUDVAULT_SESSION_PERSIST');
    }

    const { data, error } = await activeClient.auth.signInWithPassword({
      email,
      password,
      options: {
        captchaToken,
      },
    });

    if (error) throw error;

    // Set httpOnly cookie via backend proxy endpoint
    if (data?.session?.access_token) {
      try {
        const apiUrl = import.meta.env.VITE_API_URL || '';
        await fetch(`${apiUrl}/api/auth/set-cookie`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token
          })
        });
      } catch (cErr) {
        console.warn('Backend set-cookie warning:', cErr);
      }
    }

    // Check if account is suspended before fully setting session
    try {
      const { data: profileData, error: profileError } = await activeClient
        .from('profiles')
        .select('is_suspended')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profileError) {
        console.warn('Could not check suspension status on login:', profileError);
      } else if (profileData && profileData.is_suspended) {
        await activeClient.auth.signOut();
        throw new Error('Your account has been suspended by the administrator. Please contact aayushparekh26@gmail.com.');
      }
    } catch (profileErr) {
      if (profileErr.message?.includes('suspended')) {
        throw profileErr;
      }
    }

    setSession(data.session);
    setUser(data.session?.user || null);
    return data;
  };

  // Register handler
  const register = async (email, password, fullName, college, captchaToken) => {
    const activeClient = getOrInitSupabase();

    const { data, error } = await activeClient.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          college: college,
        },
        captchaToken,
      },
    });

    if (error) throw error;

    if (data?.session?.access_token) {
      try {
        const apiUrl = import.meta.env.VITE_API_URL || '';
        await fetch(`${apiUrl}/api/auth/set-cookie`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token
          })
        });
      } catch (cErr) {
        console.warn('Backend set-cookie warning on register:', cErr);
      }
    }

    return data;
  };

  // Sign out handler
  const logout = async () => {
    setLoading(false);
    setUser(null);
    setSession(null);
    const activeClient = supabase || getOrInitSupabase();
    try {
      const apiUrl = import.meta.env.VITE_API_URL || '';
      fetch(`${apiUrl}/api/auth/clear-cookie`, {
        method: 'POST',
        credentials: 'include'
      }).catch(() => {});
    } catch {}

    try {
      if (activeClient) {
        await activeClient.auth.signOut({ scope: 'local' }).catch(() => {});
      }
    } catch (err) {
      console.warn('Sign out warning:', err);
    } finally {
      setUser(null);
      setSession(null);
      setLoading(false);
      setRecoveryStatus((status) => status === 'ready' ? null : status);
      try {
        localStorage.removeItem('sb-gxccllaqtdiuvnrialta-auth-token');
        sessionStorage.removeItem('sb-gxccllaqtdiuvnrialta-auth-token');
      } catch {}
    }
  };

  // Self account deletion RPC handler
  const deleteOwnAccount = async () => {
    const activeClient = getOrInitSupabase();
    const { error } = await activeClient.rpc('delete_own_account');
    if (error) throw error;
    await logout();
  };

  // Helper to wipe local Supabase configurations
  const resetConfig = () => {
    localStorage.removeItem('CLOUDVAULT_SUPABASE_URL');
    localStorage.removeItem('CLOUDVAULT_SUPABASE_ANON_KEY');
    window.location.reload();
  };

  // Save config from Wizard Setup
  const saveWizardConfig = (url, key) => {
    localStorage.setItem('CLOUDVAULT_SUPABASE_URL', url.trim());
    localStorage.setItem('CLOUDVAULT_SUPABASE_ANON_KEY', key.trim());
    window.location.reload();
  };

  const value = {
    user,
    session,
    loading,
    supabase,
    config,
    needsSetup,
    recoveryStatus,
    clearRecovery: () => setRecoveryStatus(null),
    login,
    register,
    logout,
    deleteOwnAccount,
    resetConfig,
    saveWizardConfig
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
