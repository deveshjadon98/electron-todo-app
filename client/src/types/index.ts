// Shared types for client
export type TodoState = 'TODO' | 'ONGOING' | 'DONE';

export interface User {
  id: string;
  name: string;
}

export interface Todo {
  id: string;
  title: string;
  state: TodoState;
  createdBy: string;
  lastUpdated: string;
}

export interface Room {
  id: string;
  key: string;
  createdBy: string;
  todos: Todo[];
}

export const STATE_TRANSITIONS: Record<TodoState, TodoState[]> = {
  'TODO': ['ONGOING'],
  'ONGOING': ['DONE', 'TODO'],
  'DONE': ['ONGOING']
};

export interface SocketEvents {
  todoAdded: (todo: Todo) => void;
  todoUpdated: (todo: Todo) => void;
  todoDeleted: (todoId: string) => void;
}