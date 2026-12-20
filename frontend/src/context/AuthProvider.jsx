import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { authApi } from '../api/auth.js';
import { ApiError, setUnauthorizedHandler } from '../lib/api.js';
import { clearAllLocalData, loadSession, saveSession } from '../lib/offlineDb.js';
import { AuthContext } from './AuthContext.js';

const INITIAL = { status: 'loading', user: null, error: null };
const SIGNED_OUT = { status: 'unauthenticated', user: null, error: null };

/** Simpan profil sesi; bila yang masuk user lain, buang dulu data lokal milik user sebelumnya. */
async function rememberUser(user) {
  const previous = await loadSession();
  if (previous?.user && previous.user.id !== user.id) await clearAllLocalData();
  await saveSession(user);
}

/**
 * Status login diambil dari server lewat GET /api/auth/me.
 * status: 'loading' | 'authenticated' | 'unauthenticated' | 'error'
 *
 *  - Internet/server mati (gagal terhubung): pengguna TIDAK dilempar ke login. Jika ada profil tersimpan,
 *    sesi dipulihkan dari IndexedDB (offlineSession = true) dan data terakhir ditampilkan.
 *  - Sesi benar-benar habis (401): semua data lokal dibersihkan dan pengguna diminta login.
 *  - Logout: semua data lokal selalu dibersihkan.
 */
export default function AuthProvider({ children }) {
  const [state, setState] = useState(INITIAL);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [offlineSession, setOfflineSession] = useState(false);
  const statusRef = useRef(state.status);

  useEffect(() => {
    statusRef.current = state.status;
  }, [state.status]);

  const expire = useCallback(async () => {
    await clearAllLocalData();
    setOfflineSession(false);
    setSessionExpired(true);
    setState(SIGNED_OUT);
  }, []);

  const check = useCallback(async (signal) => {
    setState(INITIAL);
    try {
      const user = await authApi.me(signal);
      saveSession(user);
      setOfflineSession(false);
      setState({ status: 'authenticated', user, error: null });
    } catch (err) {
      if (err?.name === 'AbortError') return;
      if (err instanceof ApiError && err.status === 401) {
        await clearAllLocalData();
        setOfflineSession(false);
        setState(SIGNED_OUT);
      } else if (err instanceof ApiError && err.isNetworkError) {
        const saved = await loadSession();
        if (saved?.user) {
          setOfflineSession(true);
          setState({ status: 'authenticated', user: saved.user, error: null });
        } else {
          setState({ status: 'error', user: null, error: err.message });
        }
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

  // Request apa pun yang dibalas 401 saat sedang login = sesi habis -> bersihkan data lokal, minta login.
  useEffect(() => {
    return setUnauthorizedHandler(() => {
      if (statusRef.current === 'authenticated') expire();
    });
  }, [expire]);

  /** Setelah kembali online: pastikan sesi dari salinan lokal masih berlaku (tanpa tampilan loading). */
  const refreshSession = useCallback(async () => {
    try {
      const user = await authApi.me();
      saveSession(user);
      setOfflineSession(false);
      setState((s) => (s.status === 'authenticated' ? { ...s, user } : s));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) await expire();
      // gagal terhubung / server bermasalah: biarkan, akan dicoba lagi nanti
    }
  }, [expire]);

  const login = useCallback(async (credentials) => {
    const user = await authApi.login(credentials);
    await rememberUser(user);
    setSessionExpired(false);
    setOfflineSession(false);
    setState({ status: 'authenticated', user, error: null });
    return user;
  }, []);

  const register = useCallback(async (data) => {
    const user = await authApi.register(data); // backend langsung membuat sesi login
    await rememberUser(user);
    setSessionExpired(false);
    setOfflineSession(false);
    setState({ status: 'authenticated', user, error: null });
    return user;
  }, []);

  /**
   * Keluar. Data lokal (profil, cache, antrean) SELALU dibersihkan, juga saat offline.
   * @returns {Promise<{serverLoggedOut: boolean}>} false bila server tidak sempat memutus sesinya
   */
  const logout = useCallback(async () => {
    let serverLoggedOut = true;
    try {
      await authApi.logout();
    } catch {
      serverLoggedOut = false;
    }
    await clearAllLocalData();
    setSessionExpired(false);
    setOfflineSession(false);
    setState(SIGNED_OUT);
    return { serverLoggedOut };
  }, []);

  const retry = useCallback(() => check(), [check]);
  const clearSessionExpired = useCallback(() => setSessionExpired(false), []);

  const value = useMemo(
    () => ({ ...state, sessionExpired, offlineSession, clearSessionExpired, login, register, logout, retry, refreshSession }),
    [state, sessionExpired, offlineSession, clearSessionExpired, login, register, logout, retry, refreshSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
