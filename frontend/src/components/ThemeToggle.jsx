import { useTheme } from '../context/ThemeContext';

// Three-way switch: Light / Dark / System. "System" is the default and
// follows the OS setting live, so the app matches the rest of the desktop.
const OPTIONS = [
  { value: 'light', label: 'Light', icon: '☀' },
  { value: 'dark', label: 'Dark', icon: '☾' },
  { value: 'system', label: 'System', icon: '◐' },
];

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <div
      role="radiogroup"
      aria-label="Colour theme"
      className="flex rounded-[5px] border border-line bg-surface p-0.5"
    >
      {OPTIONS.map((o) => {
        const active = theme === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            title={o.label}
            onClick={() => setTheme(o.value)}
            className={`flex flex-1 items-center justify-center gap-1 rounded-[4px] px-2 py-1 text-xs font-medium transition-colors ${
              active
                ? 'bg-accent text-white'
                : 'text-ink-2 hover:bg-[var(--color-hover)] hover:text-ink'
            }`}
          >
            <span aria-hidden="true">{o.icon}</span>
            <span className="sr-only sm:not-sr-only">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
