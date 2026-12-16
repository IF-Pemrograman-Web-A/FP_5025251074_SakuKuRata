import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../lib/api.js';
import { focusFirstInvalid } from '../lib/dom.js';
import { pickFieldErrors, validateLogin } from '../lib/validators.js';
import { useAuth } from '../hooks/useAuth.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import AuthLayout from '../components/layout/AuthLayout.jsx';
import Alert from '../components/ui/Alert.jsx';
import Button from '../components/ui/Button.jsx';
import TextField from '../components/ui/TextField.jsx';

const FIELDS = ['email', 'password'];

export default function LoginPage() {
  usePageTitle('Masuk');
  const { login, sessionExpired, clearSessionExpired } = useAuth();
  const formRef = useRef(null);
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;

    const clientErrors = validateLogin(values);
    setFormError('');
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) {
      focusFirstInvalid(formRef.current);
      return;
    }

    clearSessionExpired();
    setLoading(true);
    try {
      await login(values);
      // Berhasil: PublicOnlyRoute otomatis memindahkan ke Dasbor tanpa reload.
    } catch (err) {
      const fieldErrors = err instanceof ApiError ? pickFieldErrors(err.errors, FIELDS) : {};
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
        focusFirstInvalid(formRef.current);
      } else {
        setFormError(err.message || 'Gagal masuk. Silakan coba lagi.');
      }
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Masuk ke akun Anda"
      description="Lihat dompet dan catatan keuangan Anda."
      footer={
        <>
          Belum punya akun?{' '}
          <Link to="/register" className="font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-900">
            Daftar sekarang
          </Link>
        </>
      }
    >
      {sessionExpired && (
        <Alert variant="info" className="mb-4">
          Sesi Anda telah berakhir. Silakan masuk kembali.
        </Alert>
      )}
      {formError && (
        <Alert variant="error" className="mb-4">
          {formError}
        </Alert>
      )}

      <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-4">
        <TextField
          label="Email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="nama@email.com"
          required
          value={values.email}
          onChange={handleChange}
          error={errors.email}
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={values.password}
          onChange={handleChange}
          error={errors.password}
        />
        <p className="sr-only" role="status">
          {loading ? 'Sedang memproses login' : ''}
        </p>
        <Button type="submit" loading={loading} loadingText="Memproses..." className="w-full">
          Masuk
        </Button>
      </form>

      <p className="mt-5 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm text-slate-700">
        Coba akun demo: <span className="font-semibold">demo@sakukurata.test</span> / <span className="font-semibold">password123</span>
      </p>
    </AuthLayout>
  );
}
