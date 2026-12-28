const LEVELS = ["Low", "Medium", "High"];

export function EnergyPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (energy: number) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1 font-semibold">{label}</legend>
      <div className="flex gap-2">
        {LEVELS.map((name, i) => (
          <button
            key={name}
            type="button"
            className="choice"
            aria-pressed={value === i + 1}
            onClick={() => onChange(i + 1)}
          >
            {name}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
