import React, { useState, useMemo, useCallback } from 'react';
import { Todo, TodoState, User } from '../types';
import './TodoItem.css';

interface TodoItemProps {
  todo: Todo;
  currentUser: User;
  onMoveTodo: (todoId: string, newState: TodoState) => Promise<void>;
  onDeleteTodo: (todoId: string) => Promise<void>;
  validTransitions: TodoState[];
}

export const TodoItem: React.FC<TodoItemProps> = React.memo(({
  todo,
  currentUser,
  onMoveTodo,
  onDeleteTodo,
  validTransitions
}) => {
  const [isLoading, setIsLoading] = useState(false);

  const handleMoveTodo = useCallback(async (newState: TodoState) => {
    setIsLoading(true);
    try {
      await onMoveTodo(todo.id, newState);
    } catch (err) {
      console.error('Failed to move todo:', err);
    } finally {
      setIsLoading(false);
    }
  }, [onMoveTodo, todo.id]);

  const handleDeleteTodo = useCallback(async () => {
    if (!window.confirm('Are you sure you want to delete this todo?')) {
      return;
    }

    setIsLoading(true);
    try {
      await onDeleteTodo(todo.id);
    } catch (err) {
      console.error('Failed to delete todo:', err);
    } finally {
      setIsLoading(false);
    }
  }, [onDeleteTodo, todo.id]);

  const canDelete = useMemo(() => todo.createdBy === currentUser.id, [todo.createdBy, currentUser.id]);
  const formattedDate = useMemo(() => new Date(todo.lastUpdated).toLocaleString(), [todo.lastUpdated]);
  
  const creatorName = useMemo(() => {
    if (todo.createdBy === currentUser.id) {
      return `You (${currentUser.name})`;
    }
    return `User-${todo.createdBy.substring(0, 8)}`;
  }, [todo.createdBy, currentUser.id, currentUser.name]);

  const itemClass = useMemo(() => {
    switch (todo.state) {
      case 'TODO':
        return 'todo-item todo-state';
      case 'ONGOING':
        return 'todo-item ongoing-state';
      case 'DONE':
        return 'todo-item done-state';
      default:
        return 'todo-item';
    }
  }, [todo.state]);

  return (
    <div className={itemClass} data-todo-id={todo.id}>
      <div className="todo-title">{todo.title}</div>
      <div className="todo-meta">
        <div className="created-by">
          {creatorName}
        </div>
        <div className="last-updated">
          {formattedDate}
        </div>
      </div>
      <div className="todo-actions">
        {validTransitions.map(state => (
          <button
            key={state}
            className="move-btn"
            onClick={() => handleMoveTodo(state)}
            disabled={isLoading}
          >
            {state}
          </button>
        ))}
        {canDelete && (
          <button
            className="delete-btn"
            onClick={handleDeleteTodo}
            disabled={isLoading}
          >
            Delete
          </button>
        )}
      </div>
    </div>
  );
});