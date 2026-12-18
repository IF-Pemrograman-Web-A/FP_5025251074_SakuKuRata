import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCompactRupiah, formatRupiah } from '../../lib/format.js';

const EMERALD = '#047857'; // emerald-700: kontras 5,5:1 terhadap putih
const GRID = '#d1fae5'; // emerald-100
const TEXT = '#334155'; // slate-700

const truncate = (text) => (text.length > 18 ? `${text.slice(0, 17)}…` : text);
const prefersReducedMotion = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Grafik batang mendatar pengeluaran per kategori (mendatar agar nama kategori panjang tetap terbaca di HP).
 * Dimuat malas (lazy) dari ExpenseSection. data: [{ category_name, total, count }]
 */
export default function ExpenseBarChart({ data }) {
  const rows = data.map((d) => ({ name: d.category_name, total: d.total, count: d.count }));
  const height = Math.max(220, rows.length * 46 + 48);

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 0 }} accessibilityLayer={false}>
          <CartesianGrid horizontal={false} stroke={GRID} />
          <XAxis type="number" tickFormatter={formatCompactRupiah} tick={{ fill: TEXT, fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="name" width={120} tickFormatter={truncate} tick={{ fill: TEXT, fontSize: 12 }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ fill: '#ecfdf5' }}
            formatter={(value) => [formatRupiah(value), 'Pengeluaran']}
            contentStyle={{ borderRadius: 12, border: `1px solid ${GRID}`, fontSize: 14 }}
          />
          <Bar dataKey="total" name="Pengeluaran" fill={EMERALD} radius={[0, 6, 6, 0]} maxBarSize={28} isAnimationActive={!prefersReducedMotion()} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
