import { useId, useRef, useState } from 'react';

/**
 * Tabs shown as a side rail on large screens and as pills on small ones. Each tab is
 * { key, label, icon, content }. Every panel stays mounted, so edits that are not saved yet
 * survive a look at another tab.
 */
export default function SettingsTabs({ tabs }) {
  const id = useId();
  const [active, setActive] = useState(tabs[0].key);
  const buttons = useRef({});

  const onKeyDown = (event) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = tabs.findIndex((tab) => tab.key === active);
    const next = tabs[(index + step + tabs.length) % tabs.length].key;
    setActive(next);
    buttons.current[next].focus();
  };

  return (
    <div className="lg:flex lg:rounded-lg lg:border lg:bg-surface lg:shadow-card">
      <div
        role="tablist"
        aria-label="Settings sections"
        onKeyDown={onKeyDown}
        className="mb-4 flex flex-wrap gap-1 lg:mb-0 lg:w-50 lg:shrink-0 lg:flex-col lg:flex-nowrap lg:border-r lg:p-4"
      >
        {tabs.map(({ key, label, icon: Icon }) => {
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
              className={`flex min-h-8 items-center gap-2 rounded-full border px-4 text-label-sm transition-colors lg:min-h-9 lg:rounded-md lg:border-0 lg:px-3 lg:text-label-lg ${
                isActive
                  ? 'border-primary bg-primary text-white lg:bg-primary-soft lg:text-on-primary-soft'
                  : 'bg-surface lg:bg-transparent lg:text-muted lg:hover:bg-surface-raised lg:hover:text-on-surface'
              }`}
            >
              <Icon aria-hidden="true" className="hidden size-4 shrink-0 lg:block" />
              {label}
            </button>
          );
        })}
      </div>
      {tabs.map(({ key, content }) => (
        <div
          key={key}
          role="tabpanel"
          id={`${id}-panel-${key}`}
          aria-labelledby={`${id}-tab-${key}`}
          hidden={key !== active}
          className="min-w-0 flex-1 max-lg:rounded-lg max-lg:border max-lg:bg-surface max-lg:shadow-card p-4 md:p-6"
        >
          {content}
        </div>
      ))}
    </div>
  );
}
