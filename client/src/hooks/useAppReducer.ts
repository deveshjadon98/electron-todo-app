import { useReducer } from 'react';
import { User, Todo } from '../types';

export interface AppState {
  currentUser: User | null;
  currentRoom: string | null;
  todos: Todo[];
  currentScreen: 'welcome' | 'todo';
}

export type AppAction =
  | { type: 'SET_USER'; payload: User | null }
  | { type: 'SET_ROOM'; payload: string | null }
  | { type: 'SET_SCREEN'; payload: 'welcome' | 'todo' }
  | { type: 'SET_TODOS'; payload: Todo[] }
  | { type: 'ADD_TODO'; payload: Todo }
  | { type: 'UPDATE_TODO'; payload: Todo }
  | { type: 'DELETE_TODO'; payload: string }
  | { type: 'RESET_ROOM' };

const initialState: AppState = {
  currentUser: null,
  currentRoom: null,
  todos: [],
  currentScreen: 'welcome'
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_USER':
      return {
        ...state,
        currentUser: action.payload
      };

    case 'SET_ROOM':
      return {
        ...state,
        currentRoom: action.payload
      };

    case 'SET_SCREEN':
      return {
        ...state,
        currentScreen: action.payload
      };

    case 'SET_TODOS':
      return {
        ...state,
        todos: action.payload
      };

    case 'ADD_TODO':
      return {
        ...state,
        todos: [...state.todos, action.payload]
      };

    case 'UPDATE_TODO':
      return {
        ...state,
        todos: state.todos.map(todo =>
          todo.id === action.payload.id ? action.payload : todo
        )
      };

    case 'DELETE_TODO':
      return {
        ...state,
        todos: state.todos.filter(todo => todo.id !== action.payload)
      };

    case 'RESET_ROOM':
      return {
        ...state,
        currentRoom: null,
        todos: [],
        currentScreen: 'welcome'
      };

    default:
      return state;
  }
}

export function useAppReducer() {
  return useReducer(appReducer, initialState);
}