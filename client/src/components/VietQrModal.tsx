import { formatVnd } from "../context/CartContext";

type Props = {
  open: boolean;
  amount: number;
  orderId: string;
  onClose: () => void;
};

const QR_IMAGE =
  "https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=VietQR-Mock-Payment";

export function VietQrModal({ open, amount, orderId, onClose }: Props) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-xl">
        <div className="border-b border-stone-200 px-5 py-4 text-center">
          <h2 className="text-lg font-bold text-stone-800">
            Thanh toán VietQR
          </h2>
          <p className="text-xs text-stone-500">
            Quét mã bên dưới để chuyển khoản
          </p>
        </div>

        <div className="flex flex-col items-center gap-3 px-5 py-5">
          <img
            src={QR_IMAGE}
            alt="VietQR payment code"
            className="h-64 w-64 rounded-lg border border-stone-200 bg-white object-contain"
          />
          <div className="w-full rounded-lg bg-amber-50 px-3 py-2 text-center">
            <div className="text-xs text-amber-700">Số tiền cần chuyển</div>
            <div className="text-xl font-bold text-amber-800 tabular-nums">
              {formatVnd(amount)}
            </div>
          </div>
          <div className="w-full text-center text-xs text-stone-500">
            Mã đơn: <span className="font-mono">{orderId.slice(0, 8)}</span>
          </div>
          <div className="w-full rounded-lg bg-stone-50 px-3 py-2 text-xs text-stone-600">
            Quản trị viên sẽ kiểm tra giao dịch và xác nhận đơn hàng của bạn
            sau khi nhận được thanh toán.
          </div>
        </div>

        <div className="border-t border-stone-200 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-full bg-amber-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-amber-700"
          >
            Tôi đã chuyển khoản
          </button>
        </div>
      </div>
    </div>
  );
}
