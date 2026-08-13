import { format, formatDistanceToNow, isPast, isToday, isTomorrow, differenceInDays } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Tailwind merge utility
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Format file size
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

// Format date
export function formatDate(dateStr: string | null | undefined, fmt = 'MMM d, yyyy'): string {
  if (!dateStr) return '—';
  try {
    return format(new Date(dateStr), fmt);
  } catch {
    return dateStr;
  }
}

// Format relative date
export function formatRelativeDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  try {
    const date = new Date(dateStr);
    if (isToday(date)) return 'Today';
    if (isTomorrow(date)) return 'Tomorrow';
    if (isPast(date)) return `${Math.abs(differenceInDays(date, new Date()))}d overdue`;
    const days = differenceInDays(date, new Date());
    if (days <= 7) return `In ${days} day${days === 1 ? '' : 's'}`;
    return format(date, 'MMM d, yyyy');
  } catch {
    return dateStr;
  }
}

// Days until deadline
export function daysUntilDeadline(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null;
  try {
    return differenceInDays(new Date(dateStr), new Date());
  } catch {
    return null;
  }
}

// Get priority color class
export function getPriorityClass(priority: string): string {
  const map: Record<string, string> = {
    high: 'badge-high',
    medium: 'badge-medium',
    low: 'badge-low',
  };
  return map[priority] || 'badge-medium';
}

// Get status color class
export function getStatusClass(status: string): string {
  const map: Record<string, string> = {
    pending: 'status-pending',
    in_progress: 'status-in-progress',
    completed: 'status-completed',
    overdue: 'status-overdue',
  };
  return map[status] || 'status-pending';
}

// Format status label
export function formatStatus(status: string): string {
  const map: Record<string, string> = {
    pending: 'Pending',
    in_progress: 'In Progress',
    completed: 'Completed',
    overdue: 'Overdue',
    uploaded: 'Uploaded',
    processing: 'Processing',
    failed: 'Failed',
  };
  return map[status] || status;
}

// Format priority label
export function formatPriority(priority: string): string {
  return priority.charAt(0).toUpperCase() + priority.slice(1);
}

// Get confidence level
export function getConfidenceLevel(score: number | null | undefined): 'high' | 'medium' | 'low' {
  if (score == null) return 'medium';
  if (score >= 0.8) return 'high';
  if (score >= 0.6) return 'medium';
  return 'low';
}

// Format confidence as percentage
export function formatConfidence(score: number | null | undefined): string {
  if (score == null) return '—';
  return `${Math.round(score * 100)}%`;
}

// Extract error message from API error
export function getErrorMessage(error: unknown): string {
  if (error && typeof error === 'object') {
    const err = error as any;
    if (err.response?.data?.message) return err.response.data.message;
    if (err.response?.data?.errors?.length > 0) return err.response.data.errors[0];
    if (err.message) return err.message;
  }
  return 'An unexpected error occurred. Please try again.';
}

// Truncate text
export function truncate(text: string, maxLength: number): string {
  if (!text || text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
}

// Get file type icon label
export function getFileTypeLabel(type: string): string {
  return type?.toUpperCase() || 'FILE';
}

// Format extraction method
export function formatExtractionMethod(method: string): string {
  const map: Record<string, string> = {
    nlp: 'NLP',
    rule_based: 'Rule-Based',
    ml: 'ML',
    manual: 'Manual',
    llm: 'LLM',
  };
  return map[method] || method;
}

// Generate greeting
export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
