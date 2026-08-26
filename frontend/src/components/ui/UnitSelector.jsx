import { classNames } from '../../utils/helpers.js';
import { useUnits } from '../../context/UnitContext.jsx';

export default function UnitSelector({ value, onChange, allOption = true, className, label }) {
  const { units, selectedUnit, setSelectedUnit } = useUnits();

  const isControlled = onChange != null;
  const currentValue = isControlled ? value : selectedUnit;
  const handleChange = isControlled ? onChange : setSelectedUnit;

  const options = allOption ? [{ id: '', nama_unit: 'Semua Unit' }, ...units] : units;

  return (
    <div className={classNames('relative', className)}>
      {label && <label className="font-label-sm text-label-sm text-on-surface-variant block mb-1">{label}</label>}
      <select
        value={currentValue || ''}
        onChange={(e) => handleChange?.(e.target.value)}
        className="appearance-none bg-surface-container-low border border-outline-variant text-on-surface text-body-md font-body-md rounded-lg pl-4 pr-10 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-container focus:border-transparent w-full"
      >
        {options.map((u) => (
          <option key={u.id} value={u.id}>
            {u.nama_unit}
          </option>
        ))}
      </select>
      <div className={classNames("pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-on-surface-variant", label ? "pt-5" : "")}>
        <span className="material-symbols-outlined text-[20px]">expand_more</span>
      </div>
    </div>
  );
}
