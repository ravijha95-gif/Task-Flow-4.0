export type TaskStatus = 'todo' | 'inProgress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';
export type DisplayMode = 'list' | 'grid';
export type AppView = 'tasks' | 'form' | 'stats' | 'settings';
export type ThemeKey = 'default' | 'green' | 'orange' | 'purple' | 'red' | 'sunset';
export type AppearanceMode = 'light' | 'dark';

export interface Task {
  id: number;
  title: string;
  description: string;
  assignedBy: string;
  priority: TaskPriority;
  dueDate: string; // YYYY-MM-DD
  status: TaskStatus;
  createdAt: string;
  lastModified: string;
}

export interface AppSettings {
  swipeEnabled: boolean;
  notificationsEnabled: boolean;
  confirmDeleteEnabled: boolean;
  displayMode: DisplayMode;
  collapseSectionsByDefault: boolean;
  collapsedSections: Record<TaskStatus, boolean>;
  visibleTasks: Record<TaskStatus, number>;
  theme: ThemeKey;
  appearance: AppearanceMode;
}

export interface ThemeDefinition {
  key: ThemeKey;
  label: string;
  accent: string;
  accentHover: string;
  accentSoft: string;
  accentRing: string;
  secondary: string;
  swatch: string;
}

export interface ToastNotification {
  id: number;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
}

export const THEMES: Record<ThemeKey, ThemeDefinition> = {
  default: {
    key: 'default',
    label: 'macOS Blue',
    accent: '#007aff',
    accentHover: '#0062d6',
    accentSoft: 'rgba(0, 122, 255, 0.12)',
    accentRing: 'rgba(0, 122, 255, 0.28)',
    secondary: '#5856d6',
    swatch: 'linear-gradient(135deg, #007aff, #5856d6)',
  },
  green: {
    key: 'green',
    label: 'Emerald',
    accent: '#0d9488',
    accentHover: '#0f766e',
    accentSoft: 'rgba(13, 148, 136, 0.12)',
    accentRing: 'rgba(13, 148, 136, 0.28)',
    secondary: '#059669',
    swatch: 'linear-gradient(135deg, #10b981, #0f766e)',
  },
  orange: {
    key: 'orange',
    label: 'Coral',
    accent: '#ea580c',
    accentHover: '#c2410c',
    accentSoft: 'rgba(234, 88, 12, 0.12)',
    accentRing: 'rgba(234, 88, 12, 0.28)',
    secondary: '#f43f5e',
    swatch: 'linear-gradient(135deg, #f97316, #e11d48)',
  },
  purple: {
    key: 'purple',
    label: 'Indigo',
    accent: '#6d28d9',
    accentHover: '#5b21b6',
    accentSoft: 'rgba(109, 40, 217, 0.12)',
    accentRing: 'rgba(109, 40, 217, 0.28)',
    secondary: '#4f46e5',
    swatch: 'linear-gradient(135deg, #7c3aed, #4338ca)',
  },
  red: {
    key: 'red',
    label: 'Crimson',
    accent: '#e11d48',
    accentHover: '#be123c',
    accentSoft: 'rgba(225, 29, 72, 0.12)',
    accentRing: 'rgba(225, 29, 72, 0.28)',
    secondary: '#9f1239',
    swatch: 'linear-gradient(135deg, #f43f5e, #9f1239)',
  },
  sunset: {
    key: 'sunset',
    label: 'Amber',
    accent: '#d97706',
    accentHover: '#b45309',
    accentSoft: 'rgba(217, 119, 6, 0.13)',
    accentRing: 'rgba(217, 119, 6, 0.28)',
    secondary: '#ea580c',
    swatch: 'linear-gradient(135deg, #f59e0b, #ea580c)',
  },
};

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(offset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Parses YYYY-MM-DD in local time to avoid UTC off-by-one shifts.
 */
export function parseLocalDate(isoDate: string): Date {
  if (!isoDate) return new Date();
  const parts = isoDate.split('-').map(Number);
  if (parts.length === 3 && !parts.some(Number.isNaN)) {
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  return new Date(isoDate);
}

export function isTaskOverdue(task: Pick<Task, 'dueDate' | 'status'>): boolean {
  if (task.status === 'done' || !task.dueDate) return false;
  const due = parseLocalDate(task.dueDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  return due < today;
}

export function formatShortDate(isoDate: string): string {
  const date = parseLocalDate(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return `${date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })} at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

export function createSampleTasks(): Task[] {
  const now = new Date().toISOString();
  return [
    {
      id: 1732560001,
      title: 'Finalize responsive CSS grid breakpoints for mobile release',
      description:
        'Audit 320px, 375px, 430px, iPad, and Mac desktop viewports to guarantee zero horizontal overflow and balanced card density.',
      assignedBy: 'Elena Vance',
      priority: 'high',
      dueDate: addDaysISO(1),
      status: 'inProgress',
      createdAt: now,
      lastModified: now,
    },
    {
      id: 1732560002,
      title: 'Prepare Q4 product roadmap presentation deck',
      description:
        'Consolidate engineering velocity metrics, milestone timelines, and stakeholder sign-off notes ahead of Friday review.',
      assignedBy: 'Marcus Reid',
      priority: 'high',
      dueDate: addDaysISO(-1),
      status: 'todo',
      createdAt: now,
      lastModified: now,
    },
    {
      id: 1732560003,
      title: 'Verify Excel & CSV batch task import mapping',
      description:
        'Test flexible column headers including Title, Task, Assignee, Priority, and Excel serial date numbers across sample sheets.',
      assignedBy: 'Priya Nair',
      priority: 'medium',
      dueDate: addDaysISO(3),
      status: 'todo',
      createdAt: now,
      lastModified: now,
    },
    {
      id: 1732560004,
      title: 'Audit vector icon sharpness on 2x and 3x Retina displays',
      description:
        'Confirm stroke alignment, geometric precision rendering, and accessible 44px touch targets across bottom tabs and action controls.',
      assignedBy: 'Liam O’Connor',
      priority: 'medium',
      dueDate: addDaysISO(4),
      status: 'inProgress',
      createdAt: now,
      lastModified: now,
    },
    {
      id: 1732560005,
      title: 'Update client onboarding checklist documentation',
      description:
        'Refresh screenshots and streamline the 5-step quick start guide for new workspace collaborators.',
      assignedBy: 'Hannah Park',
      priority: 'low',
      dueDate: addDaysISO(7),
      status: 'todo',
      createdAt: now,
      lastModified: now,
    },
    {
      id: 1732560006,
      title: 'Ship frosted glass Light and Dark theme tokens',
      description:
        'Completed contrast verification for translucent panels, focus rings, and tabular analytics counters.',
      assignedBy: 'Elena Vance',
      priority: 'low',
      dueDate: addDaysISO(-2),
      status: 'done',
      createdAt: now,
      lastModified: now,
    },
  ];
}
