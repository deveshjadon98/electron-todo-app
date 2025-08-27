import React, { useState, useMemo, useCallback, useLayoutEffect } from 'react';
import { Todo, TodoState, User, STATE_TRANSITIONS } from '../types';
import { TodoColumn } from './TodoColumn';
import './TodoScreen.css';

interface TodoScreenProps {
  currentUser: User;
  currentRoom: string;
  todos: Todo[];
  onAddTodo: (title: string) => Promise<void>;
  onMoveTodo: (todoId: string, newState: TodoState) => Promise<void>;
  onDeleteTodo: (todoId: string) => Promise<void>;
  onCopyRoomKey: () => void;
  onLeaveRoom: () => void;
}

export const TodoScreen: React.FC<TodoScreenProps> = ({
  currentUser,
  currentRoom,
  todos,
  onAddTodo,
  onMoveTodo,
  onDeleteTodo,
  onCopyRoomKey,
  onLeaveRoom
}) => {
  const [newTodoTitle, setNewTodoTitle] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showAddPopup, setShowAddPopup] = useState(false);
  const [lastAddedTodoId, setLastAddedTodoId] = useState<string | null>(null);
  const [showCopyToast, setShowCopyToast] = useState(false);

  const handleAddTodo = async () => {
    const title = newTodoTitle.trim();
    if (!title) return;

    setIsLoading(true);
    try {
      await onAddTodo(title);
      setNewTodoTitle('');
      setShowAddPopup(false);
    } catch (err) {
      console.error('Failed to add todo:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenPopup = () => {
    setShowAddPopup(true);
  };

  const handleClosePopup = () => {
    setShowAddPopup(false);
    setNewTodoTitle('');
  };

  const handleCopyRoomKey = useCallback(() => {
    onCopyRoomKey();
    setShowCopyToast(true);
    setTimeout(() => setShowCopyToast(false), 2000);
  }, [onCopyRoomKey]);


  const todosByState = useMemo(() => ({
    TODO: todos.filter(todo => todo.state === 'TODO'),
    ONGOING: todos.filter(todo => todo.state === 'ONGOING'),
    DONE: todos.filter(todo => todo.state === 'DONE')
  }), [todos]);

  const getValidTransitions = (currentState: TodoState): TodoState[] => {
    return STATE_TRANSITIONS[currentState] || [];
  };

  // Effect to scroll to newly added todos using useLayoutEffect for synchronous DOM updates
  useLayoutEffect(() => {
    if (todos.length === 0) return;

    // Find the most recently added todo (highest lastUpdated timestamp)
    const latestTodo = todos.reduce((latest, current) => 
      new Date(current.lastUpdated) > new Date(latest.lastUpdated) ? current : latest
    );

    // If this is a new todo we haven't scrolled to yet
    if (latestTodo.id !== lastAddedTodoId) {
      setLastAddedTodoId(latestTodo.id);
      
      // Use requestAnimationFrame for smooth DOM synchronization
      requestAnimationFrame(() => {
        const todoElement = document.querySelector(`[data-todo-id="${latestTodo.id}"]`);
        if (todoElement) {
          todoElement.scrollIntoView({ 
            behavior: 'smooth', 
            block: 'center',
            inline: 'nearest'
          });
        }
      });
    }
  }, [todos, lastAddedTodoId]);

  return (
    <div className="screen todo-screen">
      <div className="todo-header">
        
          <button
            onClick={handleOpenPopup}
            className="add-todo-btn"
          >
            Add Todo
          </button>
        
        <div className="room-info">
          <span>Room Key:</span>
          <button onClick={handleCopyRoomKey} className="room-key" title="Copy">
            {currentRoom}
          </button>
          <button onClick={onLeaveRoom} className="leave-room-btn">
            Leave
          </button>
        </div>
      </div>


      {showAddPopup && (
        <div className="popup-overlay" onClick={handleClosePopup}>
          <div className="popup-content" onClick={(e) => e.stopPropagation()}>
            <div className="popup-header">
              <h3>Add New Todo</h3>
              <button className="close-btn" onClick={handleClosePopup}>×</button>
            </div>
            <div className="popup-body">
              <textarea
                value={newTodoTitle}
                onChange={(e) => setNewTodoTitle(e.target.value)}
                placeholder="Enter your todo task..."
                rows={4}
                disabled={isLoading}
                autoFocus
              />
            </div>
            <div className="popup-footer">
              <button
                onClick={handleClosePopup}
                className="cancel-btn"
                disabled={isLoading}
              >
                Cancel
              </button>
              <button
                onClick={handleAddTodo}
                disabled={isLoading || !newTodoTitle.trim()}
                className="submit-btn"
              >
                {isLoading ? (
                  <>
                    <span className="loading-spinner"></span>
                    Adding...
                  </>
                ) : (
                  'Add Todo'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {showCopyToast && (
        <div className="copy-toast">
          Room key copied!
        </div>
      )}

      <div className="todo-columns">
        <TodoColumn
          title="TODO"
          todos={todosByState.TODO}
          currentUser={currentUser}
          onMoveTodo={onMoveTodo}
          onDeleteTodo={onDeleteTodo}
          getValidTransitions={getValidTransitions}
        />
        <TodoColumn
          title="ONGOING"
          todos={todosByState.ONGOING}
          currentUser={currentUser}
          onMoveTodo={onMoveTodo}
          onDeleteTodo={onDeleteTodo}
          getValidTransitions={getValidTransitions}
        />
        <TodoColumn
          title="DONE"
          todos={todosByState.DONE}
          currentUser={currentUser}
          onMoveTodo={onMoveTodo}
          onDeleteTodo={onDeleteTodo}
          getValidTransitions={getValidTransitions}
        />
      </div>
    </div>
  );
};