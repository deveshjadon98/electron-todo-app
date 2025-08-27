import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { App } from './App';
import { apiService } from './services/api';
import { socketService } from './services/socket';

// Mock the services
jest.mock('./services/api');
jest.mock('./services/socket');

const mockApiService = apiService as jest.Mocked<typeof apiService>;
const mockSocketService = socketService as jest.Mocked<typeof socketService>;

// Mock clipboard API
Object.assign(navigator, {
  clipboard: {
    writeText: jest.fn()
  }
});

describe('App', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSocketService.connect = jest.fn();
    mockSocketService.disconnect = jest.fn();
    mockSocketService.joinRoom = jest.fn();
    mockSocketService.on = jest.fn();
    mockSocketService.off = jest.fn();
  });

  it('renders welcome screen initially', () => {
    render(<App />);
    expect(screen.getByText('Welcome to Collaborative TODO')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter your name')).toBeInTheDocument();
  });

  it('creates user and shows welcome message', async () => {
    const mockUser = { id: 'user-123', name: 'John Doe' };
    mockApiService.createUser.mockResolvedValue(mockUser);

    render(<App />);
    
    const nameInput = screen.getByPlaceholderText('Enter your name');
    const submitButton = screen.getByText('Submit');

    await userEvent.type(nameInput, 'John Doe');
    await userEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('Create New TODO List')).toBeInTheDocument();
    });

    expect(mockApiService.createUser).toHaveBeenCalledWith('John Doe');
  });

  it('creates room and navigates to todo screen', async () => {
    const mockUser = { id: 'user-123', name: 'John Doe' };
    const mockRoom = { roomKey: 'ABC123', roomId: 'room-456' };
    
    mockApiService.createUser.mockResolvedValue(mockUser);
    mockApiService.createRoom.mockResolvedValue(mockRoom);
    mockApiService.getTodos.mockResolvedValue([]);

    render(<App />);
    
    // First submit name
    const nameInput = screen.getByPlaceholderText('Enter your name');
    const submitButton = screen.getByText('Submit');

    await userEvent.type(nameInput, 'John Doe');
    await userEvent.click(submitButton);

    // Wait for welcome message and then click create room
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('Create New TODO List')).toBeInTheDocument();
    });

    const createButton = screen.getByText('Create New TODO List');
    await userEvent.click(createButton);

    await waitFor(() => {
      expect(screen.getByText('Room Key:')).toBeInTheDocument();
      expect(screen.getByText('ABC123')).toBeInTheDocument();
    });

    expect(mockApiService.createUser).toHaveBeenCalledWith('John Doe');
    expect(mockApiService.createRoom).toHaveBeenCalledWith('user-123');
    expect(mockSocketService.connect).toHaveBeenCalled();
    expect(mockSocketService.joinRoom).toHaveBeenCalledWith('ABC123');
  });

  it('joins existing room', async () => {
    const mockUser = { id: 'user-123', name: 'John Doe' };
    
    mockApiService.createUser.mockResolvedValue(mockUser);
    mockApiService.joinRoom.mockResolvedValue({ success: true, roomKey: 'DEF456' });
    mockApiService.getTodos.mockResolvedValue([]);

    render(<App />);
    
    // First submit name
    const nameInput = screen.getByPlaceholderText('Enter your name');
    const submitButton = screen.getByText('Submit');
    await userEvent.type(nameInput, 'John Doe');
    await userEvent.click(submitButton);

    // Wait for welcome message and then click join
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('Join Existing List')).toBeInTheDocument();
    });

    const joinButton = screen.getByText('Join Existing List');
    await userEvent.click(joinButton);

    const roomKeyInput = screen.getByPlaceholderText('Enter room key (e.g., ABCD123)');
    await userEvent.type(roomKeyInput, 'def456');

    const confirmJoinButton = screen.getByText('Join Room');
    await userEvent.click(confirmJoinButton);

    await waitFor(() => {
      expect(screen.getByText('Room Key:')).toBeInTheDocument();
      expect(screen.getByText('DEF456')).toBeInTheDocument();
    });

    expect(mockApiService.createUser).toHaveBeenCalledWith('John Doe');
    expect(mockApiService.joinRoom).toHaveBeenCalledWith('DEF456', 'user-123');
  });
});

describe('TodoScreen functionality', () => {
  beforeEach(async () => {
    const mockUser = { id: 'user-123', name: 'John Doe' };
    const mockRoom = { roomKey: 'ABC123', roomId: 'room-456' };
    
    mockApiService.createUser.mockResolvedValue(mockUser);
    mockApiService.createRoom.mockResolvedValue(mockRoom);
    mockApiService.getTodos.mockResolvedValue([]);

    render(<App />);
    
    // First submit name
    const nameInput = screen.getByPlaceholderText('Enter your name');
    const submitButton = screen.getByText('Submit');

    await userEvent.type(nameInput, 'John Doe');
    await userEvent.click(submitButton);

    // Wait for welcome message and then click create room
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('Create New TODO List')).toBeInTheDocument();
    });

    const createButton = screen.getByText('Create New TODO List');
    await userEvent.click(createButton);

    await waitFor(() => {
      expect(screen.getByText('Room Key:')).toBeInTheDocument();
      expect(screen.getByText('ABC123')).toBeInTheDocument();
    });
  });

  it('adds new todo', async () => {
    const mockTodo = {
      id: 'todo-123',
      title: 'Test Todo',
      state: 'TODO' as const,
      createdBy: 'user-123',
      lastUpdated: '2023-01-01T00:00:00.000Z'
    };

    mockApiService.createTodo.mockResolvedValue(mockTodo);

    // Click Add Todo button to open popup
    const addTodoButton = screen.getByText('Add Todo');
    await userEvent.click(addTodoButton);

    // Find textarea in popup and add todo
    const todoInput = screen.getByPlaceholderText('Enter your todo task...');
    await userEvent.type(todoInput, 'Test Todo');
    
    // Get the submit button inside the popup (not the header button)
    const allAddButtons = screen.getAllByText('Add Todo');
    const submitButton = allAddButtons.find(button => button.className.includes('submit-btn'));
    await userEvent.click(submitButton!);

    expect(mockApiService.createTodo).toHaveBeenCalledWith('ABC123', 'Test Todo', 'user-123');
  });

  it('copies room key to clipboard', async () => {
    const copyButton = screen.getByTitle('Copy');
    await userEvent.click(copyButton);

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('ABC123');
  });

  it('leaves room and returns to welcome screen', async () => {
    const leaveButton = screen.getByText('Leave');
    await userEvent.click(leaveButton);

    await waitFor(() => {
      expect(screen.getByText('Welcome to Collaborative TODO')).toBeInTheDocument();
    });

    expect(mockSocketService.disconnect).toHaveBeenCalled();
  });
});