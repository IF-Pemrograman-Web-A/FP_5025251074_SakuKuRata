import { createContext } from 'react';

/** Nilai: { success(msg), error(msg), info(msg), dismiss(id) } (referensi fungsi stabil) */
export const ToastContext = createContext(null);
