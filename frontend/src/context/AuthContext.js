import { createContext } from 'react';

/**
 * Nilai: { status, user, error, sessionExpired, offlineSession, clearSessionExpired,
 *          login, register, logout, retry, refreshSession }
 * offlineSession = true bila sesi dipulihkan dari salinan lokal karena server tidak terjangkau.
 */
export const AuthContext = createContext(null);
