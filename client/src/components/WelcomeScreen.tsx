import React, { useState, useCallback } from 'react';
import { User } from '../types';
import './WelcomeScreen.css';

interface WelcomeScreenProps {
  onCreateUser: (name: string) => Promise<User | null>;
  onCreateRoom: (user: User) => Promise<string | null>;
  onJoinRoom: (user: User, roomKey: string) => Promise<boolean>;
  currentUser: User | null;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onCreateUser,
  onCreateRoom,
  onJoinRoom,
  currentUser
}) => {
  const [userName, setUserName] = useState('');
  const [roomKey, setRoomKey] = useState('');
  const [showJoinInput, setShowJoinInput] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreateUser = async () => {
    if (!userName.trim()) return;
    
    setIsLoading(true);
    setError('');
    
    try {
      await onCreateUser(userName.trim());
    } catch (err) {
      setError('Failed to create user. Make sure the server is running.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateRoom = async () => {
    if (!currentUser) {
      await handleCreateUser();
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const roomKey = await onCreateRoom(currentUser);
      if (!roomKey) {
        setError('Failed to create room');
      }
    } catch (err) {
      setError('Failed to create room');
    } finally {
      setIsLoading(false);
    }
  };

  const handleShowJoinRoom = () => {
    setShowJoinInput(true);
  };

  const handleJoinRoom = async () => {
    if (!currentUser) {
      await handleCreateUser();
      return;
    }

    if (!roomKey.trim()) return;

    setIsLoading(true);
    setError('');

    try {
      const success = await onJoinRoom(currentUser, roomKey.trim().toUpperCase());
      if (!success) {
        setError('Room not found');
      }
    } catch (err) {
      setError('Failed to join room');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = useCallback((e: React.KeyboardEvent, action: () => void) => {
    if (e.key === 'Enter') {
      action();
    }
  }, []);

  const handleUserNameKeyDown = useCallback((e: React.KeyboardEvent) => {
    handleKeyPress(e, handleCreateUser);
  }, [handleKeyPress, handleCreateUser]);

  const handleRoomKeyKeyDown = useCallback((e: React.KeyboardEvent) => {
    handleKeyPress(e, handleJoinRoom);
  }, [handleKeyPress, handleJoinRoom]);

  return (
    <div className="screen">
      <div className="welcome-card">
        <h2>Welcome to Collaborative TODO</h2>
        <p className="welcome-subtitle">
          Create your own todo list or join an existing one to collaborate with others in real-time
        </p>
        
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {!currentUser && (
          <>
            <div className="input-group">
              <label htmlFor="userName">Your Name</label>
              <input
                id="userName"
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                onKeyDown={handleUserNameKeyDown}
                placeholder="Enter your name"
                disabled={isLoading}
              />
            </div>
            
            <div className="single-button-group">
              <button
                onClick={handleCreateUser}
                disabled={isLoading || !userName.trim()}
                className="submit-name-btn"
              >
                {isLoading ? (
                  <>
                    <span className="loading-spinner"></span>
                    Submitting...
                  </>
                ) : (
                  'Submit'
                )}
              </button>
            </div>
          </>
        )}

        {currentUser && (
          <>
            <div className="user-welcome">
              <p>Welcome, <strong>{currentUser.name}</strong>!</p>
            </div>
            
            <div className="button-group">
              <button
                onClick={handleCreateRoom}
                disabled={isLoading}
                className="create-room-btn"
              >
                {isLoading ? (
                  <>
                    <span className="loading-spinner"></span>
                    Creating...
                  </>
                ) : (
                  'Create New TODO List'
                )}
              </button>
              <button
                onClick={handleShowJoinRoom}
                disabled={isLoading}
                className="join-room-btn"
              >
                Join Existing List
              </button>
            </div>
          </>
        )}

        {showJoinInput && (
          <div className="input-group">
            <label htmlFor="roomKey">Room Key</label>
            <input
              id="roomKey"
              type="text"
              value={roomKey}
              onChange={(e) => setRoomKey(e.target.value)}
              onKeyDown={handleRoomKeyKeyDown}
              placeholder="Enter room key (e.g., ABCD123)"
              disabled={isLoading}
            />
            <button
              onClick={handleJoinRoom}
              disabled={isLoading || !roomKey.trim()}
              className="confirm-join-btn"
            >
              {isLoading ? (
                <>
                  <span className="loading-spinner"></span>
                  Joining...
                </>
              ) : (
                'Join Room'
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};