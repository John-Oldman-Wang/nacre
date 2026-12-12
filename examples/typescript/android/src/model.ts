export type Filter = 'all' | 'open' | 'done';

export interface Task {
  readonly id: number;
  readonly title: string;
  done: boolean;
}

export const FILTERS: readonly { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'open', label: 'Open' },
  { id: 'done', label: 'Done' },
];

export function filterTasks(tasks: readonly Task[], filter: Filter): Task[] {
  if (filter === 'open') return tasks.filter((t) => !t.done);
  if (filter === 'done') return tasks.filter((t) => t.done);
  return [...tasks];
}

export function summaryText(tasks: readonly Task[]): string {
  const open = tasks.filter((t) => !t.done).length;
  const done = tasks.length - open;
  return `${open} open · ${done} done`;
}
