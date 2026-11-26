import * as XLSX from 'xlsx';
import {
  Task,
  TaskPriority,
  TaskStatus,
  getTodayISO,
  isTaskOverdue,
  parseLocalDate,
} from '../types/task';

export function exportTasksToExcel(tasks: Task[]): void {
  const exportData = tasks.map((task) => {
    const dueDate = parseLocalDate(task.dueDate);
    const createdDate = new Date(task.createdAt);
    const modifiedDate = new Date(task.lastModified);
    const overdue = isTaskOverdue(task);

    return {
      Title: task.title,
      Description: task.description || '',
      'Assigned By': task.assignedBy,
      Priority: task.priority.charAt(0).toUpperCase() + task.priority.slice(1),
      Status:
        task.status === 'todo'
          ? 'To Do'
          : task.status === 'inProgress'
            ? 'In Progress'
            : 'Done',
      'Due Date': dueDate.toLocaleDateString(),
      Overdue: overdue ? 'Yes' : 'No',
      'Created Date': createdDate.toLocaleDateString(),
      'Last Modified': modifiedDate.toLocaleDateString(),
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(exportData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Tasks');

  const filename = `taskflow_export_${getTodayISO()}.xlsx`;
  XLSX.writeFile(workbook, filename);
}

function parsePriority(raw: unknown): TaskPriority {
  const s = String(raw ?? '').toLowerCase();
  if (s.includes('high')) return 'high';
  if (s.includes('low')) return 'low';
  return 'medium';
}

function parseStatus(raw: unknown): TaskStatus {
  const s = String(raw ?? '').toLowerCase();
  if (s.includes('done') || s.includes('complete')) return 'done';
  if (s.includes('progress')) return 'inProgress';
  return 'todo';
}

function parseImportedDate(raw: unknown): string {
  const today = getTodayISO();
  if (raw == null || raw === '') return today;

  try {
    if (typeof raw === 'number') {
      const excelDate = new Date((raw - 25569) * 86400 * 1000);
      if (!Number.isNaN(excelDate.getTime())) {
        return excelDate.toISOString().split('T')[0];
      }
    } else if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
      const parsed = new Date(trimmed);
      if (!Number.isNaN(parsed.getTime())) {
        const y = parsed.getFullYear();
        const m = String(parsed.getMonth() + 1).padStart(2, '0');
        const d = String(parsed.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
      }
    }
  } catch {
    return today;
  }

  return today;
}

export async function parseTasksFromFile(file: File): Promise<Task[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];

  const firstSheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet);

  const now = new Date().toISOString();
  const baseId = Date.now();

  return rows.map((row, index) => {
    const title =
      row['Title'] ??
      row['Task'] ??
      row['Task Title'] ??
      row['title'] ??
      `Imported Task ${index + 1}`;
    const description = row['Description'] ?? row['Details'] ?? row['description'] ?? '';
    const assignedBy =
      row['Assigned By'] ?? row['Assignee'] ?? row['assignedBy'] ?? 'Imported';
    const priority = parsePriority(row['Priority'] ?? row['Importance'] ?? row['priority']);
    const status = parseStatus(row['Status'] ?? row['status']);
    const dueDate = parseImportedDate(row['Due Date'] ?? row['dueDate'] ?? row['Due']);

    return {
      id: baseId + index,
      title: String(title).trim() || `Imported Task ${index + 1}`,
      description: String(description).trim(),
      assignedBy: String(assignedBy).trim() || 'Imported',
      priority,
      dueDate,
      status,
      createdAt: now,
      lastModified: now,
    };
  });
}
