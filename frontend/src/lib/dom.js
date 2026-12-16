/** Pindahkan fokus ke input pertama yang bertanda aria-invalid="true" (setelah render selesai). */
export function focusFirstInvalid(formElement) {
  requestAnimationFrame(() => {
    formElement?.querySelector('[aria-invalid="true"]')?.focus();
  });
}
