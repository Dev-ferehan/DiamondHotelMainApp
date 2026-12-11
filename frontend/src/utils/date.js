import { format } from 'date-fns';

function formatDate(raw) {
  try {
    return format(new Date(raw), 'MM - dd - yyyy');
  } catch {
    return raw ?? '—';
  }
}
export { formatDate };
