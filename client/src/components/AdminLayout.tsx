import { Outlet } from "react-router-dom";

export function AdminLayout() {
  return (
    <div className="min-h-screen bg-stone-100">
      <header className="sticky top-0 z-30 border-b border-stone-800 bg-stone-900 text-stone-100 shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="text-xl">🍡</span>
            <div className="leading-tight">
              <div className="text-sm font-bold uppercase tracking-wide text-white">
                Bếp Admin
              </div>
              <div className="text-[10px] text-stone-400">
                Bánh Bột Lọc bếp Khoai
              </div>
            </div>
          </div>
        </div>
      </header>

      <main>
        <Outlet />
      </main>
    </div>
  );
}
