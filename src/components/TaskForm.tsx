import React, { useEffect, useState } from 'react';
import { Calendar, Check, User, X } from 'lucide-react';
import { Task, TaskPriority, TaskStatus, getTodayISO } from '../types/task';

export interface TaskFormPayload {
  title: string;
  description: string;
  assignedBy: string;
  priority: TaskPriority;
  dueDate: string;
  status: TaskStatus;
}

interface TaskFormProps {
  editingTask: Task | null;
  onSubmit: (data: TaskFormPayload) => void;
  onCancel: () => void;
}

export const TaskForm: React.FC<TaskFormProps> = ({
  editingTask,
  onSubmit,
  onCancel,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedBy, setAssignedBy] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState(getTodayISO());
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [errors, setErrors] = useState<{
    title?: string;
    assignedBy?: string;
    dueDate?: string;
  }>({});

  useEffect(() => {
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description || '');
      setAssignedBy(editingTask.assignedBy);
      setPriority(editingTask.priority);
      setDueDate(editingTask.dueDate || getTodayISO());
      setStatus(editingTask.status);
    } else {
      setTitle('');
      setDescription('');
      setAssignedBy('');
      setPriority('medium');
      setDueDate(getTodayISO());
      setStatus('todo');
    }
    setErrors({});
  }, [editingTask]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: typeof errors = {};

    if (!title.trim()) nextErrors.title = 'Task title is required.';
    if (!assignedBy.trim()) nextErrors.assignedBy = 'Assigned by is required.';
    if (!dueDate) nextErrors.dueDate = 'Due date is required.';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSubmit({
      title: title.trim(),
      description: description.trim(),
      assignedBy: assignedBy.trim(),
      priority,
      dueDate,
      status,
    });
  };

  return (
    <div className="max-w-2xl mx-auto w-full">
      <div className="glass-panel rounded-[22px] p-5 sm:p-7">
        <div className="mb-6">
          <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            {editingTask ? 'Edit Task' : 'Create New Task'}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {editingTask
              ? 'Update task details, priority level, or schedule.'
              : 'Capture an action item with clear ownership and deadline.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* Task Title */}
          <div>
            <label
              htmlFor="taskTitle"
              className="block text-[13.5px] font-medium text-slate-700 dark:text-slate-200 mb-1.5"
            >
              Task Title <span className="text-rose-500">*</span>
            </label>
            <input
              id="taskTitle"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
              }}
              placeholder="e.g., Review Q4 design architecture"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[12px] text-[15px] bg-white/80 dark:bg-slate-900/70 text-slate-900 dark:text-white placeholder:text-slate-400 border border-slate-900/10 dark:border-white/12 focus:outline-none focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent-ring)] transition-all"
            />
            {errors.title && (
              <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                {errors.title}
              </p>
            )}
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="taskDescription"
              className="block text-[13.5px] font-medium text-slate-700 dark:text-slate-200 mb-1.5"
            >
              Description
            </label>
            <textarea
              id="taskDescription"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add notes, acceptance criteria, or links..."
              className="w-full px-3.5 py-2.5 rounded-[12px] text-[15px] bg-white/80 dark:bg-slate-900/70 text-slate-900 dark:text-white placeholder:text-slate-400 border border-slate-900/10 dark:border-white/12 focus:outline-none focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent-ring)] transition-all resize-y min-h-[96px]"
            />
          </div>

          {/* Responsive 2-column row: Assigned By & Due Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="taskAssignedBy"
                className="block text-[13.5px] font-medium text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Assigned By <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={1.75}
                />
                <input
                  id="taskAssignedBy"
                  type="text"
                  value={assignedBy}
                  onChange={(e) => {
                    setAssignedBy(e.target.value);
                    if (errors.assignedBy)
                      setErrors((prev) => ({ ...prev, assignedBy: undefined }));
                  }}
                  placeholder="Your name"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-[12px] text-[15px] bg-white/80 dark:bg-slate-900/70 text-slate-900 dark:text-white placeholder:text-slate-400 border border-slate-900/10 dark:border-white/12 focus:outline-none focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent-ring)] transition-all"
                />
              </div>
              {errors.assignedBy && (
                <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {errors.assignedBy}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="taskDueDate"
                className="block text-[13.5px] font-medium text-slate-700 dark:text-slate-200 mb-1.5"
              >
                Due Date <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Calendar
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={1.75}
                />
                <input
                  id="taskDueDate"
                  type="date"
                  value={dueDate}
                  onChange={(e) => {
                    setDueDate(e.target.value);
                    if (errors.dueDate)
                      setErrors((prev) => ({ ...prev, dueDate: undefined }));
                  }}
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-[12px] text-[15px] font-mono-tabular bg-white/80 dark:bg-slate-900/70 text-slate-900 dark:text-white border border-slate-900/10 dark:border-white/12 focus:outline-none focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent-ring)] transition-all"
                />
              </div>
              {errors.dueDate && (
                <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {errors.dueDate}
                </p>
              )}
            </div>
          </div>

          {/* Priority Segmented Control (macOS/iOS style) */}
          <div>
            <span className="block text-[13.5px] font-medium text-slate-700 dark:text-slate-200 mb-2">
              Priority
            </span>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-[13px] bg-slate-900/[0.06] dark:bg-white/[0.07]">
              {(
                [
                  { value: 'low', label: 'Low' },
                  { value: 'medium', label: 'Medium' },
                  { value: 'high', label: 'High' },
                ] as const
              ).map((opt) => {
                const active = priority === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPriority(opt.value)}
                    className={`min-h-[40px] rounded-[10px] text-sm font-medium transition-all whitespace-nowrap ${
                      active
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Status Selector (shown when editing) */}
          {editingTask && (
            <div>
              <span className="block text-[13.5px] font-medium text-slate-700 dark:text-slate-200 mb-2">
                Status
              </span>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-[13px] bg-slate-900/[0.06] dark:bg-white/[0.07]">
                {(
                  [
                    { value: 'todo', label: 'To Do' },
                    { value: 'inProgress', label: 'In Progress' },
                    { value: 'done', label: 'Done' },
                  ] as const
                ).map((opt) => {
                  const active = status === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setStatus(opt.value)}
                      className={`min-h-[40px] rounded-[10px] text-sm font-medium transition-all whitespace-nowrap ${
                        active
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Submit / Cancel Buttons */}
          <div className="pt-3 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 py-2.5 rounded-[12px] text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-900/[0.06] dark:bg-white/[0.08] hover:bg-slate-900/[0.1] dark:hover:bg-white/[0.14] active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <X className="w-4 h-4" strokeWidth={1.85} />
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-6 py-2.5 rounded-[12px] text-sm font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] shadow-sm active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <Check className="w-4 h-4" strokeWidth={2.2} />
              {editingTask ? 'Update Task' : 'Add Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
