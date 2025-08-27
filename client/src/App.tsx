import React, { useEffect, useCallback } from 'react';
import { User, Todo, TodoState } from './types';
import { apiService } from './services/api';
import { socketService } from './services/socket';
import { WelcomeScreen } from './components/WelcomeScreen';
import { TodoScreen } from './components/TodoScreen';
import { useAppReducer } from './hooks/useAppReducer';
import './App.css';

export const App: React.FC = () => {
  const [state, dispatch] = useAppReducer();

  const handleTodoAdded = useCallback((todo: Todo) => {
    dispatch({ type: 'ADD_TODO', payload: todo });
  }, [dispatch]);

  const handleTodoUpdated = useCallback((updatedTodo: Todo) => {
    dispatch({ type: 'UPDATE_TODO', payload: updatedTodo });
  }, [dispatch]);

  const handleTodoDeleted = useCallback((todoId: string) => {
    dispatch({ type: 'DELETE_TODO', payload: todoId });
  }, [dispatch]);

  const setupSocketListeners = useCallback(() => {
    socketService.on('todoAdded', handleTodoAdded);
    socketService.on('todoUpdated', handleTodoUpdated);
    socketService.on('todoDeleted', handleTodoDeleted);
  }, [handleTodoAdded, handleTodoUpdated, handleTodoDeleted]);

  const disconnectSocket = useCallback(() => {
    socketService.disconnect();
  }, []);

  const handleCreateUser = async (name: string): Promise<User | null> => {
    try {
      const user = await apiService.createUser(name);
      dispatch({ type: 'SET_USER', payload: user });
      return user;
    } catch (err) {
      console.error('Failed to create user:', err);
      throw err;
    }
  };

  const handleCreateRoom = async (user: User): Promise<string | null> => {
    try {
      const { roomKey } = await apiService.createRoom(user.id);
      await connectToRoom(roomKey);
      return roomKey;
    } catch (err) {
      console.error('Failed to create room:', err);
      throw err;
    }
  };

  const handleJoinRoom = async (user: User, roomKey: string): Promise<boolean> => {
    try {
      await apiService.joinRoom(roomKey, user.id);
      await connectToRoom(roomKey);
      return true;
    } catch (err) {
      console.error('Failed to join room:', err);
      return false;
    }
  };

  const connectToRoom = async (roomKey: string) => {
    disconnectSocket();
    socketService.connect();
    socketService.joinRoom(roomKey);
    setupSocketListeners();

    dispatch({ type: 'SET_ROOM', payload: roomKey });
    
    // Load existing todos
    try {
      const existingTodos = await apiService.getTodos(roomKey);
      dispatch({ type: 'SET_TODOS', payload: existingTodos });
    } catch (err) {
      console.error('Failed to load todos:', err);
    }

    dispatch({ type: 'SET_SCREEN', payload: 'todo' });
  };

  const handleAddTodo = async (title: string): Promise<void> => {
    if (!state.currentRoom || !state.currentUser) return;

    try {
      await apiService.createTodo(state.currentRoom, title, state.currentUser.id);
    } catch (err) {
      console.error('Failed to add todo:', err);
      throw err;
    }
  };

  const handleMoveTodo = async (todoId: string, newState: TodoState): Promise<void> => {
    if (!state.currentRoom || !state.currentUser) return;

    try {
      await apiService.updateTodoState(state.currentRoom, todoId, newState, state.currentUser.id);
    } catch (err) {
      console.error('Failed to move todo:', err);
      throw err;
    }
  };

  const handleDeleteTodo = async (todoId: string): Promise<void> => {
    if (!state.currentRoom || !state.currentUser) return;

    try {
      await apiService.deleteTodo(state.currentRoom, todoId, state.currentUser.id);
    } catch (err) {
      console.error('Failed to delete todo:', err);
      throw err;
    }
  };

  const handleCopyRoomKey = () => {
    if (state.currentRoom) {
      navigator.clipboard.writeText(state.currentRoom);
    }
  };

  const handleLeaveRoom = () => {
    disconnectSocket();
    dispatch({ type: 'RESET_ROOM' });
  };

  useEffect(() => {
    return disconnectSocket;
  }, [disconnectSocket]);

  return (
    <div className="container">
      <header>
        <h1>Collaborative TODO</h1>
        <div className="user-info">
          {state.currentUser && `Welcome, ${state.currentUser.name}`}
        </div>
      </header>

      {state.currentScreen === 'welcome' ? (
        <WelcomeScreen
          currentUser={state.currentUser}
          onCreateUser={handleCreateUser}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
        />
      ) : (
        state.currentUser && state.currentRoom && (
          <TodoScreen
            currentUser={state.currentUser}
            currentRoom={state.currentRoom}
            todos={state.todos}
            onAddTodo={handleAddTodo}
            onMoveTodo={handleMoveTodo}
            onDeleteTodo={handleDeleteTodo}
            onCopyRoomKey={handleCopyRoomKey}
            onLeaveRoom={handleLeaveRoom}
          />
        )
      )}
    </div>
  );
};