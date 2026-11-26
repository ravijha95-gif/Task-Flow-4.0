import React from 'react';
import { Task, isTaskOverdue } from '../types/task';

interface StatsViewProps {
  tasks: Task[];
}

export const StatsView: React.FC<StatsViewProps> = ({ tasks }) => {
  const total = tasks.length;
  const todoCount = tasks.filter((t) => t.status === 'todo').length;
  const inProgressCount = tasks.filter((t) => t.status === 'inProgress').length;
  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const overdueCount = tasks.filter((t) => isTaskOverdue(t)).length;

  const highCount = tasks.filter((t) => t.priority === 'high').length;
  const mediumCount = tasks.filter((t) => t.priority === 'medium').length;
  const lowCount = tasks.filter((t) => t.priority === 'low').length;

  const pct = (value: number) => (total > 0 ? Math.round((value / total) * 100) : 0);
  const completionRate = pct(doneCount);

  // SVG completion ring geometry
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (completionRate / 100) * circumference;

  const kpis = [
    {
      label: 'Total Tasks',
      value: total,
      detail: `${todoCount + inProgressCount} active`,
      accentClass: 'text-[var(--accent)]',
    },
    {
      label: 'Completed',
      value: doneCount,
      detail: `${completionRate}% completion`,
      accentClass: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'Overdue',
      value: overdueCount,
      detail: overdueCount === 0 ? 'All on schedule' : 'Needs attention',
      accentClass:
        overdueCount > 0
          ? 'text-rose-600 dark:text-rose-400'
          : 'text-slate-700 dark:text-slate-200',
    },
    {
      label: 'High Priority',
      value: highCount,
      detail: `${pct(highCount)}% of workload`,
      accentClass: 'text-amber-600 dark:text-amber-400',
    },
  ];

  const statusBars = [
    {
      label: 'To Do',
      count: todoCount,
      percent: pct(todoCount),
      barStyle: { backgroundColor: 'var(--accent)' },
    },
    {
      label: 'In Progress',
      count: inProgressCount,
      percent: pct(inProgressCount),
      barStyle: { backgroundColor: '#f59e0b' },
    },
    {
      label: 'Done',
      count: doneCount,
      percent: pct(doneCount),
      barStyle: { backgroundColor: '#10b981' },
    },
  ];

  const priorityBars = [
    {
      label: 'High Priority',
      count: highCount,
      percent: pct(highCount),
      barStyle: { backgroundColor: '#e11d48' },
    },
    {
      label: 'Medium Priority',
      count: mediumCount,
      percent: pct(mediumCount),
      barStyle: { backgroundColor: '#d97706' },
    },
    {
      label: 'Low Priority',
      count: lowCount,
      percent: pct(lowCount),
      barStyle: { backgroundColor: '#10b981' },
    },
  ];

  return (
    <div className="space-y-5">
      {/* KPI Strip: 2 columns on compact mobile, 4 columns on desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {kpis.map((item) => (
          <div
            key={item.label}
            className="glass-panel rounded-[20px] p-4 sm:p-5 flex flex-col justify-between min-w-0"
          >
            <span className="text-[13px] font-medium text-slate-500 dark:text-slate-400">
              {item.label}
            </span>
            <div
              className={`mt-2 font-mono-tabular text-3xl sm:text-[34px] font-semibold leading-none tracking-tight ${item.accentClass}`}
            >
              {item.value}
            </div>
            <span className="mt-2.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              {item.detail}
            </span>
          </div>
        ))}
      </div>

      {/* Completion Ring + Distribution Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
        {/* Completion Velocity Summary */}
        <div className="glass-panel rounded-[22px] p-5 sm:p-6 flex flex-col items-center justify-center text-center">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white self-start">
            Completion Progress
          </h3>
          <div className="my-5 relative w-28 h-28 flex items-center justify-center">
            <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                strokeWidth="8"
                className="stroke-slate-900/[0.08] dark:stroke-white/[0.1]"
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                strokeWidth="8"
                strokeLinecap="round"
                style={{
                  stroke: 'var(--accent)',
                  strokeDasharray: circumference,
                  strokeDashoffset,
                  transition: 'stroke-dashoffset 400ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              />
            </svg>
            <span className="absolute font-mono-tabular text-2xl font-semibold text-slate-900 dark:text-white">
              {completionRate}%
            </span>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            <span className="font-mono-tabular font-medium text-slate-800 dark:text-slate-200">
              {doneCount}
            </span>{' '}
            of{' '}
            <span className="font-mono-tabular font-medium text-slate-800 dark:text-slate-200">
              {total}
            </span>{' '}
            tasks completed
          </p>
        </div>

        {/* Status Distribution */}
        <div className="glass-panel rounded-[22px] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Status Distribution
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Breakdown across workflow stages
            </p>
          </div>
          <div className="mt-5 space-y-4">
            {statusBars.map((bar) => (
              <div key={bar.label}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {bar.label}
                  </span>
                  <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                    {bar.count} ({bar.percent}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-900/[0.07] dark:bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${bar.percent}%`,
                      ...bar.barStyle,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Priority Distribution */}
        <div className="glass-panel rounded-[22px] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Priority Distribution
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Urgency mix across all tasks
            </p>
          </div>
          <div className="mt-5 space-y-4">
            {priorityBars.map((bar) => (
              <div key={bar.label}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {bar.label}
                  </span>
                  <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                    {bar.count} ({bar.percent}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-900/[0.07] dark:bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${bar.percent}%`,
                      ...bar.barStyle,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
