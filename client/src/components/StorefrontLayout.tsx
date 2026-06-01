import { useState } from "react";
import { Outlet } from "react-router-dom";
import { OrderLookupModal } from "./OrderLookupModal";

export function StorefrontLayout() {
  const [lookupOpen, setLookupOpen] = useState(false);

  return (
    <div className="min-h-screen bg-amber-50">
      <header className="sticky top-0 z-30 border-b border-amber-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
            <h1 className="text-xl font-bold text-amber-700 sm:text-2xl">
              Bánh Bột Lọc bếp Khoai
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setLookupOpen(true)}
            className="shrink-0 rounded-full border border-amber-300 bg-white px-3 py-2 text-xs font-semibold text-amber-800 shadow-sm transition hover:bg-amber-100 sm:px-4 sm:text-sm"
          >
            🔍 <span className="ml-1">Tra cứu đơn hàng</span>
          </button>
        </div>
      </header>

      <Outlet />

      <OrderLookupModal
        open={lookupOpen}
        onClose={() => setLookupOpen(false)}
      />
    </div>
  );
}
