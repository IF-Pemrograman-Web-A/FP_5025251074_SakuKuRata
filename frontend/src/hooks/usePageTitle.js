import { useEffect } from 'react';

/** Judul tab/halaman yang berbeda per halaman (penting untuk pembaca layar). */
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · SakuKuRata` : 'SakuKuRata';
  }, [title]);
}
