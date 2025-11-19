// src/components/Header.jsx
export default function Header() {
  return (
    <header className="rounded-2xl bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-6xl mx-auto px-6 sm:px-8 py-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-gray-900">
            WW2 Search
          </h1>
          <div className="text-xs text-gray-500 mt-1">Search historic records across multiple databases</div>
        </div>

        <nav className="hidden sm:flex gap-6 text-sm text-gray-600">
          <a className="hover:text-gray-900 hover:underline" href="#">Search</a>
          <a className="hover:text-gray-900 hover:underline" href="#">About</a>
          <a className="hover:text-gray-900 hover:underline" href="#">Help</a>
        </nav>
      </div>
    </header>
  );
}
