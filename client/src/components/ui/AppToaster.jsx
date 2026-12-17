import { Toaster } from 'sonner';
import { useTheme } from '../../hooks/useTheme.js';

const tone = (name, token) => ({
  [`--${name}-bg`]: `var(--${token}-soft)`,
  [`--${name}-border`]: `color-mix(in oklab, var(--${token}) 35%, transparent)`,
  [`--${name}-text`]: `var(--on-${token}-soft)`,
});

const style = {
  fontFamily: 'inherit',
  '--border-radius': '10px',
  '--normal-bg': 'var(--surface)',
  '--normal-border': 'var(--border)',
  '--normal-text': 'var(--on-surface)',
  ...tone('success', 'success'),
  ...tone('error', 'danger'),
};

export default function AppToaster() {
  const { theme } = useTheme();
  return <Toaster theme={theme} position="top-right" richColors closeButton style={style} />;
}
