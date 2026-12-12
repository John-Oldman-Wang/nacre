/// <reference types="@nacrejs/types/android" />
// TypeScript on Android: typed state, typed view wrappers and literal Android enums checked by tsc.
import { FILTERS, filterTasks, summaryText, type Filter, type Task } from './model';
import { ActionButton, Label, Section, TextInput, layoutPage, rounded } from './ui';

application.addEventListener('activitycreate', (e) => {
  const container = layoutPage(e.activity);

  let nextId = 1;
  let filter: Filter = 'all';
  const tasks: Task[] = [
    { id: nextId++, title: 'Try npm run check', done: true },
    { id: nextId++, title: 'Tap a task to toggle', done: false },
    { id: nextId++, title: 'Add another item', done: false },
  ];

  // 1. Add a typed task from an EditText
  const addTask = (title: string): void => {
    tasks.unshift({ id: nextId++, title, done: false });
    console.log(`added: ${title}`);
    render();
  };
  const input = TextInput('New task…', 'done', addTask);
  input.layout = { width: 0, weight: 1, margin: { end: 10 } };
  const addButton = ActionButton('Add', () => {
    const trimmed = input.text.trim();
    if (trimmed === '') return;
    addTask(trimmed);
    input.text = '';
    input.blur();
  });
  const inputRow = new LinearLayout();
  inputRow.layout = { width: 'matchParent' };
  inputRow.gravity = ['centerVertical'];
  inputRow.addView(input);
  inputRow.addView(addButton);
  Section(container, '1. New task (typed input)', inputRow);

  // 2. Typed filter buttons
  const status = Label('', 14, false, '#6b7280');
  const filterRow = new LinearLayout();
  filterRow.layout = { width: 'matchParent' };
  const filterButtons = new Map<Filter, TextView>();
  FILTERS.forEach((f, idx) => {
    const btn = ActionButton(f.label, () => {
      filter = f.id;
      render();
    }, '#e5e7eb', '#1b1f2a');
    btn.layout = { width: 0, weight: 1, margin: idx === 0 ? undefined : { start: 8 } };
    filterButtons.set(f.id, btn);
    filterRow.addView(btn);
  });
  Section(container, '2. Filter (Filter union)', filterRow, status);

  // 3. Task list + clear completed button
  const listStack = new LinearLayout();
  listStack.orientation = 'vertical';
  listStack.layout = { width: 'matchParent' };
  const clearButton = ActionButton('Clear completed', () => {
    for (let i = tasks.length - 1; i >= 0; i--) {
      if (tasks[i].done) tasks.splice(i, 1);
    }
    render();
  }, '#fee2e2', '#dc2626');
  clearButton.layout = { width: 'matchParent', margin: { top: 10 } };
  Section(container, '3. Tasks (tap to toggle)', listStack, clearButton);

  function render(): void {
    status.text = summaryText(tasks);
    clearButton.visibility = tasks.some((t) => t.done) ? 'visible' : 'gone';
    for (const f of FILTERS) {
      const btn = filterButtons.get(f.id);
      if (!btn) continue;
      const active = f.id === filter;
      btn.background = rounded(active ? '#2f6fed' : '#e5e7eb', 8);
      btn.textColor = active ? '#ffffff' : '#1b1f2a';
    }
    listStack.removeAllViews();
    const visible = filterTasks(tasks, filter);
    if (visible.length === 0) {
      listStack.addView(Label('No matching tasks', 15, false, '#9ca3af'));
      return;
    }
    visible.forEach((task, index) => {
      const row = Label(`${task.done ? '✓' : '○'}  ${task.title}`, 16, false, task.done ? '#6b7280' : '#1b1f2a');
      Object.assign(row, { paddingTop: 8, paddingBottom: 8, paddingStart: 4, paddingEnd: 4 });
      if (index > 0) row.layout = { margin: { top: 4 } };
      row.addEventListener('click', () => {
        task.done = !task.done;
        render();
      });
      listStack.addView(row);
    });
  }

  render();
  console.log('typescript example ready');
});
