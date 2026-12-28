import { AREA_KEYS, AREAS, type Area } from "@/lib/areas";

export function AreaPicker({
  value,
  onChange,
}: {
  value: Area;
  onChange: (area: Area) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1 font-semibold">Area</legend>
      <div className="grid grid-cols-3 gap-2">
        {AREA_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            className="choice flex items-center gap-2 px-2 text-left leading-tight"
            aria-pressed={value === key}
            onClick={() => onChange(key)}
          >
            <span
              className="h-5 w-1.5 shrink-0 rounded-sm"
              style={{ background: AREAS[key].color }}
            />
            {AREAS[key].label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
