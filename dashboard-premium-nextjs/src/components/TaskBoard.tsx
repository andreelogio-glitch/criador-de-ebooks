'use client';

import { useState, useEffect } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useTaskStore, Task } from '@/store/taskStore';
import TaskItem from './TaskItem';
import BulkActions from './BulkActions';
import { tasksAPI } from '@/lib/api';

interface TaskBoardProps {
  squadId: number;
}

export default function TaskBoard({ squadId }: TaskBoardProps) {
  const { tasks, fetchTasks } = useTaskStore();
  const [localTasks, setLocalTasks] = useState<Task[]>([]);
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);

  const squadTasks = tasks
    .filter(t => t.squadId === squadId)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  useEffect(() => {
    setLocalTasks(squadTasks);
  }, [squadTasks]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = localTasks.findIndex(t => t.id === active.id);
      const newIndex = localTasks.findIndex(t => t.id === over.id);

      const newTasks = arrayMove(localTasks, oldIndex, newIndex);
      setLocalTasks(newTasks);

      // Update backend with new order
      try {
        const reorderedTasks = newTasks.map((task, idx) => ({
          id: task.id,
          order: idx,
        }));
        await tasksAPI.reorder(squadId, reorderedTasks);
      } catch (error) {
        console.error('Erro ao reordenar tarefas:', error);
        setLocalTasks(squadTasks);
      }
    }
  };

  const handleSelectTask = (taskId: number) => {
    const newSelected = new Set(selectedTaskIds);
    if (newSelected.has(taskId)) {
      newSelected.delete(taskId);
    } else {
      newSelected.add(taskId);
    }
    setSelectedTaskIds(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedTaskIds.size === localTasks.length) {
      setSelectedTaskIds(new Set());
    } else {
      setSelectedTaskIds(new Set(localTasks.map(t => t.id)));
    }
  };

  const handleBulkStatusChange = async (status: string) => {
    try {
      setLoading(true);
      const taskIds = Array.from(selectedTaskIds);
      await tasksAPI.bulkUpdate(taskIds, { status });
      await fetchTasks();
      setSelectedTaskIds(new Set());
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (!confirm('Tem certeza que deseja deletar essas tarefas?')) return;
    try {
      setLoading(true);
      const taskIds = Array.from(selectedTaskIds);
      await tasksAPI.bulkDelete(taskIds);
      await fetchTasks();
      setSelectedTaskIds(new Set());
    } catch (error) {
      console.error('Erro ao deletar tarefas:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {selectedTaskIds.size > 0 && (
        <BulkActions
          selectedCount={selectedTaskIds.size}
          totalCount={localTasks.length}
          onSelectAll={handleSelectAll}
          onStatusChange={handleBulkStatusChange}
          onDelete={handleBulkDelete}
          loading={loading}
        />
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={localTasks.map(t => t.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-3">
            {localTasks.length === 0 ? (
              <div className="card-premium text-center text-slate-400">
                Nenhuma tarefa encontrada para este squad
              </div>
            ) : (
              localTasks.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  isSelected={selectedTaskIds.has(task.id)}
                  onSelect={() => handleSelectTask(task.id)}
                />
              ))
            )}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
