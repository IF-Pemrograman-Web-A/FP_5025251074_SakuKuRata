import { formatNumber } from '../../lib/format.js';
import TextField from './TextField.jsx';

/**
 * Input nominal rupiah bulat. `value` = string digit ('' = kosong); tampil dengan pemisah ribuan Indonesia
 * ("1.500.000"). onChange menerima string digit baru.
 */
export default function MoneyField({ value, onChange, ...rest }) {
  const display = value === '' ? '' : formatNumber(Number(value));
  return (
    <TextField
      prefix="Rp"
      inputMode="numeric"
      autoComplete="off"
      value={display}
      onChange={(event) => onChange(event.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 13))}
      {...rest}
    />
  );
}
