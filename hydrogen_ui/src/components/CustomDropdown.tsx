import { useState, useRef, useEffect } from "react";

export interface CustomDropdownOption {
  label: string;
  value: string;
}

interface CustomDropdownProps {
  options: CustomDropdownOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

const CustomDropdown: React.FC<CustomDropdownProps> = ({ options, value, onChange, placeholder = "Select...", className, disabled = false }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    } else {
      document.removeEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const selectedLabel = options.find(o => o.value === value)?.label || "";

  return (
    <div className={`relative w-full ${className || ""}`} ref={ref}>
      <button
        type="button"
        className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-white dark:bg-[#232b36] text-gray-900 dark:text-white border border-gray-300 dark:border-[#3b4252] font-medium text-lg focus:outline-none focus:ring-2 focus:ring-green-400 transition"
        onClick={() => !disabled && setOpen(v => !v)}
        disabled={disabled}
      >
        <span>{selectedLabel || placeholder}</span>
        <svg className={`ml-2 w-5 h-5 transition-transform duration-200 ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"/></svg>
      </button>
      {open && (
        <div className="absolute left-0 right-0 mt-2 bg-white dark:bg-[#232b36] border border-gray-300 dark:border-[#3b4252] rounded-xl shadow-lg z-20">
          <ul className="py-1">
            {options.map(opt => (
              <li key={opt.value}>
                <button
                  type="button"
                  className={`w-full text-left px-4 py-3 text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-[#2d3748] transition ${value === opt.value ? "bg-gray-200 dark:bg-[#334155]" : ""}`}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  disabled={disabled}
                >
                  {opt.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default CustomDropdown;
