'use client';

import { CSS } from '@dnd-kit/utilities';
import { useSortable } from '@dnd-kit/sortable';
import { Task } from '@/store/taskStore';

interface TaskItemProps {
  task: Task;
  isSelected: boolean;
  onSelect: () => void;
}

export default function TaskItem({ task, isSelected, onSelect }: TaskItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const statusColors: Record<string, string> = {
    'em progresso': 'bg-blue-500/20 text-blue-300',
    'aguardando': 'bg-amber-500/20 text-amber-300',
    'concluído': 'bg-green-500/20 text-green-300',
  };

  const statusIcons: Record<string, string> = {
    'em progresso': '⚡',
    'aguardando': '⏸️',
    'concluído': '✅',
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`card-premium flex items-center gap-4 transition-all ${
        isSelected ? 'border-2 border-purple-500 bg-purple-500/10' : ''
      } ${isDragging ? 'ring-2 ring-purple-400' : ''}`}
    >
      {/* Checkbox */}
      <input
        type="checkbox"
        checked={isSelected}
        onChange={onSelect}
        className="h-5 w-5 cursor-pointer rounded border-gray-400 text-purple-600 focus:ring-2 focus:ring-purple-500"
      />

      {/* Drag Handle */}
      <div
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing text-slate-400 hover:text-slate-200 transition-colors"
        title="Arraste para reordenar"
      >
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path d="M10 3a1.5 1.5 0 110 3 1.5 1.5 0 010-3zM10 8.5a1.5 1.5 0 110 3 1.5 1.5 0 010-3zM10 14a1.5 1.5 0 110 3 1.5 1.5 0 010-3z" />
        </svg>
      </div>

      {/* Task Content */}
      <div className="flex-1">
        <h4 className="font-semibold text-slate-50">{task.title}</h4>
        <p className="mt-1 text-xs text-slate-400">ID: {task.id}</p>
      </div>

      {/* Status Badge */}
      <span
        className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ${
          statusColors[task.status] || 'bg-slate-700 text-slate-300'
        }`}
      >
        {statusIcons[task.status]} {task.status}
      </span>
    </div>
  );
}
