export default function DashboardPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
      <p className="mt-1 text-sm text-gray-500">Welcome to KharchaPani — خرچ پانی</p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: 'Total Expenses', value: 'PKR 0', sub: 'This month' },
          { label: 'Budget Used', value: '0%', sub: 'of monthly limit' },
          { label: 'Bills Due', value: '0', sub: 'in next 7 days' },
        ].map((card) => (
          <div key={card.label} className="rounded-xl border bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">{card.label}</p>
            <p className="mt-1 text-2xl font-semibold">{card.value}</p>
            <p className="text-xs text-gray-400">{card.sub}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
