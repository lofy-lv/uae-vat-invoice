import { useId, useRef, useState } from 'react';

/**
 * Settings sections as a row of pill tabs above the panel. Each tab is
 * { key, label, content }. Every panel stays mounted, so edits that are not saved yet
 * survive a look at another tab. `aside` sits beside the panel on wide screens, below the
 * tab row so both cards start at the same height.
 */
export default function SettingsTabs({ tabs, aside }) {
  const id = useId();
  const [active, setActive] = useState(tabs[0].key);
  const buttons = useRef({});

  const onKeyDown = (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = tabs.findIndex((tab) => tab.key === active);
    const next = tabs[(index + step + tabs.length) % tabs.length].key;
    setActive(next);
    buttons.current[next].focus();
  };

  return (
    <div>
      <div
        role="tablist"
        aria-label="Settings sections"
        onKeyDown={onKeyDown}
        className="mb-4 flex flex-wrap gap-2"
      >
        {tabs.map(({ key, label }) => {
          const isActive = key === active;
          return (
            <button
              key={key}
              ref={(node) => {
                buttons.current[key] = node;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${key}`}
              aria-controls={`${id}-panel-${key}`}
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActive(key)}
              className={`flex min-h-8 items-center rounded-full border px-4 text-label-sm transition-colors lg:min-h-10 lg:px-5 lg:text-label-lg ${
                isActive
                  ? 'border-primary bg-primary text-white'
                  : 'bg-surface hover:bg-surface-raised'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
      <div className="grid items-start gap-4 lg:gap-6 split:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          {tabs.map(({ key, content }) => (
            <div
              key={key}
              role="tabpanel"
              id={`${id}-panel-${key}`}
              aria-labelledby={`${id}-tab-${key}`}
              hidden={key !== active}
              className="rounded-lg border bg-surface p-4 shadow-card md:p-6"
            >
              {content}
            </div>
          ))}
        </div>
        {aside}
      </div>
    </div>
  );
}
