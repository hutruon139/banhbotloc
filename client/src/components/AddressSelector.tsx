import type { AddressType } from "../types";

type Props = {
  addressType: AddressType;
  building: string;
  onAddressTypeChange: (t: AddressType) => void;
  onBuildingChange: (v: string) => void;
  buildingError?: string;
};

const BUILDINGS = ["S1", "S2", "S3", "S5", "Khác"];

export function AddressSelector({
  addressType,
  building,
  onAddressTypeChange,
  onBuildingChange,
  buildingError,
}: Props) {
  return (
    <div className="flex flex-col gap-2 text-sm">
      <span className="font-medium text-stone-700">
        Địa chỉ giao hàng<span className="ml-0.5 text-red-500">*</span>
      </span>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onAddressTypeChange("MITEK")}
          className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
            addressType === "MITEK"
              ? "border-amber-600 bg-amber-50 text-amber-800"
              : "border-stone-300 bg-white text-stone-600 hover:border-stone-400"
          }`}
        >
          MITEK
        </button>
        <button
          type="button"
          onClick={() => onAddressTypeChange("VINHOMES")}
          className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
            addressType === "VINHOMES"
              ? "border-amber-600 bg-amber-50 text-amber-800"
              : "border-stone-300 bg-white text-stone-600 hover:border-stone-400"
          }`}
        >
          VINHOMES
        </button>
      </div>

      {addressType === "VINHOMES" && (
        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-stone-600">
            Toà / Căn hộ<span className="ml-0.5 text-red-500">*</span>
          </span>
          <div className="flex flex-wrap gap-1.5">
            {BUILDINGS.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => onBuildingChange(b === "Khác" ? "" : b)}
                className={`rounded-full border px-3 py-1 text-xs transition ${
                  building === b
                    ? "border-amber-600 bg-amber-100 text-amber-800"
                    : "border-stone-300 bg-white text-stone-600 hover:border-stone-400"
                }`}
              >
                {b}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={building}
            onChange={(e) => onBuildingChange(e.target.value)}
            placeholder="VD: S2 - 1208"
            className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-stone-800 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-200 ${
              buildingError ? "border-red-400" : "border-stone-300"
            }`}
          />
          {buildingError && (
            <span className="text-xs text-red-600">{buildingError}</span>
          )}
        </div>
      )}
    </div>
  );
}
