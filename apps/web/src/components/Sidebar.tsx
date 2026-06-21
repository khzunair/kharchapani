const NAV_ITEMS = [
  { label: 'Dashboard', href: '/' },
  { label: 'Expenses', href: '/expenses' },
  { label: 'Bills', href: '/bills' },
  { label: 'Budget', href: '/budget' },
  { label: 'Reports', href: '/reports' },
  { label: 'Family', href: '/family' },
  { label: 'Settings', href: '/settings' },
];

export function Sidebar() {
  return (
    <aside className="flex h-full w-56 flex-col border-r bg-white px-4 py-6">
      <div className="mb-8">
        <span className="text-xl font-bold text-brand-600">KharchaPani</span>
        <span className="ml-1 text-xs text-gray-400">خرچ پانی</span>
      </div>

      <nav className="flex-1 space-y-1">
        {NAV_ITEMS.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="block rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-brand-50 hover:text-brand-600"
          >
            {item.label}
          </a>
        ))}
      </nav>

      <div className="border-t pt-4 text-xs text-gray-400">Free plan</div>
    </aside>
  );
}
