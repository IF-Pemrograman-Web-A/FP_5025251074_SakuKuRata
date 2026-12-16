import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../lib/api.js';
import { focusFirstInvalid } from '../lib/dom.js';
import { pickFieldErrors, validateRegister } from '../lib/validators.js';
import { useAuth } from '../hooks/useAuth.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import AuthLayout from '../components/layout/AuthLayout.jsx';
import Alert from '../components/ui/Alert.jsx';
import Button from '../components/ui/Button.jsx';
import TextField from '../components/ui/TextField.jsx';

const FIELDS = ['name', 'email', 'password'];

export default function RegisterPage() {
  usePageTitle('Daftar');
  const { register } = useAuth();
  const formRef = useRef(null);
  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' });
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

    const clientErrors = validateRegister(values);
    setFormError('');
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) {
      focusFirstInvalid(formRef.current);
      return;
    }

    setLoading(true);
    try {
      await register(values);
      // Berhasil: backend sudah membuat sesi login, PublicOnlyRoute memindahkan ke Dasbor.
    } catch (err) {
      const fieldErrors = err instanceof ApiError ? pickFieldErrors(err.errors, FIELDS) : {};
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
        focusFirstInvalid(formRef.current);
      } else {
        setFormError(err.message || 'Pendaftaran gagal. Silakan coba lagi.');
      }
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Buat akun baru"
      description="Gratis. Cukup beberapa detik."
      footer={
        <>
          Sudah punya akun?{' '}
          <Link to="/login" className="font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-900">
            Masuk
          </Link>
        </>
      }
    >
      {formError && (
        <Alert variant="error" className="mb-4">
          {formError}
        </Alert>
      )}

      <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-4">
        <TextField
          label="Nama"
          name="name"
          autoComplete="name"
          placeholder="Nama lengkap Anda"
          required
          value={values.name}
          onChange={handleChange}
          error={errors.name}
        />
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
          autoComplete="new-password"
          hint="Minimal 8 karakter."
          required
          value={values.password}
          onChange={handleChange}
          error={errors.password}
        />
        <TextField
          label="Ulangi password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          value={values.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
        />
        <p className="sr-only" role="status">
          {loading ? 'Sedang membuat akun' : ''}
        </p>
        <Button type="submit" loading={loading} loadingText="Membuat akun..." className="w-full">
          Daftar
        </Button>
      </form>
    </AuthLayout>
  );
}
