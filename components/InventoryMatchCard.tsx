export default function InventoryMatchCard({
  inventory,
  category,
}: {
  inventory: any;
  category: string;
}) {
  const formatNumber = (num: any): string => {
    if (!num) return "N/A";
    return Number(num).toLocaleString("en-IN");
  };

  const matchPct = inventory.matchPercentage || 0;
  const catConfig: Record<string, { label: string; color: string; bg: string }> = {
    Exact: { label: "Exact Match", color: "#166534", bg: "#dcfce7" },
    Good: { label: "Good Match", color: "#15803d", bg: "#bbf7d0" },
    Partial: { label: "Partial Match", color: "#b45309", bg: "#fef3c7" },
  };
  const cfg = catConfig[category] || catConfig.Partial;

  return (
    <div className="bg-white border rounded-xl p-5 shadow-sm hover:shadow-md transition border-gray-200">
      <div className="flex justify-between items-start mb-3">
        <div>
          <h3 className="font-bold text-gray-900 text-lg">
            {inventory.address?.locality || "Property"} — {inventory.type || "N/A"}
          </h3>
          <p className="text-sm text-gray-600">
            {inventory.address?.city || ""} {inventory.address?.society ? "• " + inventory.address.society : ""}
          </p>
        </div>
        <div className="px-3 py-1 rounded-full text-xs font-bold" style={{ backgroundColor: cfg.bg, color: cfg.color }}>
          {cfg.label} • {matchPct}%
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
        <div>
          <p className="text-gray-500 text-xs uppercase tracking-wider">Transaction</p>
          <p className="text-gray-700 font-medium capitalize">{inventory.transactionType || "N/A"}</p>
        </div>
        <div>
          <p className="text-gray-500 text-xs uppercase tracking-wider">BHK</p>
          <p className="text-gray-700 font-medium">{inventory.configuration?.bedrooms || "N/A"} BHK</p>
        </div>
        <div>
          <p className="text-gray-500 text-xs uppercase tracking-wider">Area</p>
          <p className="text-gray-700 font-medium">
            {inventory.area?.superBuiltup ? `${formatNumber(inventory.area.superBuiltup)} ${inventory.area?.unit || "sqft"}` : "N/A"}
          </p>
        </div>
        <div>
          <p className="text-gray-500 text-xs uppercase tracking-wider">Price / Rent</p>
          <p className="text-gray-700 font-medium">
            {inventory.financial?.price ? `₹${formatNumber(inventory.financial.price)}` : inventory.financial?.rent ? `₹${formatNumber(inventory.financial.rent)}/mo` : "N/A"}
          </p>
        </div>
      </div>

      {inventory.building?.furnishing && (
        <div className="mt-3 pt-3 border-t">
          <p className="text-gray-500 text-xs uppercase tracking-wider">Furnishing</p>
          <p className="text-gray-700 font-medium capitalize">{inventory.building.furnishing}</p>
        </div>
      )}

      {inventory.matchedFields && inventory.matchedFields.length > 0 && (
        <div className="mt-3 pt-3 border-t">
          <p className="text-gray-500 text-xs uppercase tracking-wider">Matched Fields</p>
          <div className="flex flex-wrap gap-1 mt-1">
            {inventory.matchedFields.map((field: any, idx: number) => (
              <span key={idx} className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 text-xs">
                {String(field)}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
