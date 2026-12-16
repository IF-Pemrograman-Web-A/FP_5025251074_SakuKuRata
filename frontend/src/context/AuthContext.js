import { createContext } from 'react';

/** Nilai: { status, user, error, sessionExpired, clearSessionExpired, login, register, logout, retry } */
export const AuthContext = createContext(null);
