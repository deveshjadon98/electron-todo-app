import React, { useMemo } from 'react';
import { Todo, TodoState, User } from '../types';
import { TodoItem } from './TodoItem';
import './TodoColumn.css';

interface TodoColumnProps {
  title: string;
  todos: Todo[];
  currentUser: User;
  onMoveTodo: (todoId: string, newState: TodoState) => Promise<void>;
  onDeleteTodo: (todoId: string) => Promise<void>;
  getValidTransitions: (currentState: TodoState) => TodoState[];
}

export const TodoColumn: React.FC<TodoColumnProps> = React.memo(({
  title,
  todos,
  currentUser,
  onMoveTodo,
  onDeleteTodo,
  getValidTransitions
}) => {
  const columnClass = useMemo(() => {
    switch (title) {
      case 'TODO':
        return 'column todo-column';
      case 'ONGOING':
        return 'column ongoing-column';
      case 'DONE':
        return 'column done-column';
      default:
        return 'column';
    }
  }, [title]);

  return (
    <div className={columnClass}>
      <h3>{title}</h3>
      <div className="todo-list">
        {todos.map(todo => (
          <TodoItem
            key={todo.id}
            todo={todo}
            currentUser={currentUser}
            onMoveTodo={onMoveTodo}
            onDeleteTodo={onDeleteTodo}
            validTransitions={getValidTransitions(todo.state)}
          />
        ))}
      </div>
    </div>
  );
});