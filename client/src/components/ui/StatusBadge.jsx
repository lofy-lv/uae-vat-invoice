import Badge from './Badge.jsx';

const TONES = { draft: 'neutral', issued: 'success', void: 'danger' };
const LABELS = { draft: 'Draft', issued: 'Issued', void: 'Void' };

export default function StatusBadge({ status }) {
  return <Badge tone={TONES[status]}>{LABELS[status] ?? status}</Badge>;
}
