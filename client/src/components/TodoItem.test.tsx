import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { TodoItem } from './TodoItem';
import { Todo, User, TodoState } from '../types';

const mockTodo: Todo = {
  id: 'todo-123',
  title: 'Test Todo',
  state: 'TODO',
  createdBy: 'user-123',
  lastUpdated: '2023-01-01T00:00:00.000Z'
};

const mockUser: User = {
  id: 'user-123',
  name: 'Test User'
};

const mockProps = {
  todo: mockTodo,
  currentUser: mockUser,
  onMoveTodo: jest.fn(),
  onDeleteTodo: jest.fn(),
  validTransitions: ['ONGOING'] as TodoState[]
};

// Mock window.confirm
Object.defineProperty(window, 'confirm', {
  writable: true,
  value: jest.fn()
});

describe('TodoItem', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (window.confirm as jest.Mock).mockReturnValue(true);
  });

  it('renders todo information correctly', () => {
    render(<TodoItem {...mockProps} />);

    expect(screen.getByText('Test Todo')).toBeInTheDocument();
    expect(screen.getByText(/Created by: User-user-123/)).toBeInTheDocument();
    expect(screen.getByText(/Last updated:/)).toBeInTheDocument();
  });

  it('shows valid transition buttons', () => {
    render(<TodoItem {...mockProps} />);

    expect(screen.getByText('ONGOING')).toBeInTheDocument();
    expect(screen.queryByText('DONE')).not.toBeInTheDocument();
  });

  it('shows delete button for todo creator', () => {
    render(<TodoItem {...mockProps} />);

    expect(screen.getByText('Delete')).toBeInTheDocument();
  });

  it('does not show delete button for non-creator', () => {
    const props = {
      ...mockProps,
      currentUser: { id: 'different-user', name: 'Different User' }
    };

    render(<TodoItem {...props} />);

    expect(screen.queryByText('Delete')).not.toBeInTheDocument();
  });

  it('calls onMoveTodo when transition button is clicked', async () => {
    render(<TodoItem {...mockProps} />);

    const ongoingButton = screen.getByText('ONGOING');
    await userEvent.click(ongoingButton);

    expect(mockProps.onMoveTodo).toHaveBeenCalledWith('todo-123', 'ONGOING');
  });

  it('calls onDeleteTodo when delete button is clicked and confirmed', async () => {
    render(<TodoItem {...mockProps} />);

    const deleteButton = screen.getByText('Delete');
    await userEvent.click(deleteButton);

    expect(window.confirm).toHaveBeenCalledWith('Are you sure you want to delete this todo?');
    expect(mockProps.onDeleteTodo).toHaveBeenCalledWith('todo-123');
  });

  it('does not call onDeleteTodo when delete is cancelled', async () => {
    (window.confirm as jest.Mock).mockReturnValue(false);

    render(<TodoItem {...mockProps} />);

    const deleteButton = screen.getByText('Delete');
    await userEvent.click(deleteButton);

    expect(window.confirm).toHaveBeenCalled();
    expect(mockProps.onDeleteTodo).not.toHaveBeenCalled();
  });
});