import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { authApi } from '../api/auth.js';
import { ApiError, setUnauthorizedHandler } from '../lib/api.js';
import { AuthContext } from './AuthContext.js';

const INITIAL = { status: 'loading', user: null, error: null };

/**
 * Status login diambil dari server lewat GET /api/auth/me (bukan disimpan di browser).
 * status: 'loading' | 'authenticated' | 'unauthenticated' | 'error'
 */
export default function AuthProvider({ children }) {
  const [state, setState] = useState(INITIAL);
  const [sessionExpired, setSessionExpired] = useState(false);
  const statusRef = useRef(state.status);

  useEffect(() => {
    statusRef.current = state.status;
  }, [state.status]);

  const check = useCallback(async (signal) => {
    setState(INITIAL);
    try {
      const user = await authApi.me(signal);
      setState({ status: 'authenticated', user, error: null });
    } catch (err) {
      if (err?.name === 'AbortError') return;
      if (err instanceof ApiError && err.status === 401) {
        setState({ status: 'unauthenticated', user: null, error: null });
      } else {
        setState({
          status: 'error',
          user: null,
          error: err instanceof ApiError ? err.message : 'Gagal memeriksa sesi login.',
        });
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    check(controller.signal);
    return () => controller.abort();
  }, [check]);

  // Request apa pun yang dibalas 401 saat sedang login = sesi habis -> kembali ke halaman login.
  useEffect(() => {
    return setUnauthorizedHandler(() => {
      if (statusRef.current !== 'authenticated') return;
      setSessionExpired(true);
      setState({ status: 'unauthenticated', user: null, error: null });
    });
  }, []);

  const login = useCallback(async (credentials) => {
    const user = await authApi.login(credentials);
    setSessionExpired(false);
    setState({ status: 'authenticated', user, error: null });
    return user;
  }, []);

  const register = useCallback(async (data) => {
    const user = await authApi.register(data); // backend langsung membuat sesi login
    setSessionExpired(false);
    setState({ status: 'authenticated', user, error: null });
    return user;
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout(); // jika gagal, error dilempar dan status login tetap
    setState({ status: 'unauthenticated', user: null, error: null });
  }, []);

  const retry = useCallback(() => check(), [check]);
  const clearSessionExpired = useCallback(() => setSessionExpired(false), []);

  const value = useMemo(
    () => ({ ...state, sessionExpired, clearSessionExpired, login, register, logout, retry }),
    [state, sessionExpired, clearSessionExpired, login, register, logout, retry],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
