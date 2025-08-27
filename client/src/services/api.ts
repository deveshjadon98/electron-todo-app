import { User, Todo, Room } from '../types';

const API_BASE_URL = 'http://localhost:3001/api';

class ApiService {
  private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Network error' }));
      throw new Error(errorData.error || `HTTP ${response.status}`);
    }

    return response.json();
  }

  async createUser(name: string): Promise<User> {
    return this.request<User>('/users', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  }

  async createRoom(userId: string): Promise<{ roomKey: string; roomId: string }> {
    return this.request<{ roomKey: string; roomId: string }>('/rooms', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
  }

  async joinRoom(roomKey: string, userId: string): Promise<{ success: boolean; roomKey: string }> {
    return this.request<{ success: boolean; roomKey: string }>(`/rooms/${roomKey}/join`, {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
  }

  async getTodos(roomKey: string): Promise<Todo[]> {
    return this.request<Todo[]>(`/rooms/${roomKey}/todos`);
  }

  async createTodo(roomKey: string, title: string, userId: string): Promise<Todo> {
    return this.request<Todo>(`/rooms/${roomKey}/todos`, {
      method: 'POST',
      body: JSON.stringify({ title, userId }),
    });
  }

  async updateTodoState(roomKey: string, todoId: string, newState: string, userId: string): Promise<Todo> {
    return this.request<Todo>(`/rooms/${roomKey}/todos/${todoId}`, {
      method: 'PUT',
      body: JSON.stringify({ newState, userId }),
    });
  }

  async deleteTodo(roomKey: string, todoId: string, userId: string): Promise<{ success: boolean }> {
    return this.request<{ success: boolean }>(`/rooms/${roomKey}/todos/${todoId}`, {
      method: 'DELETE',
      body: JSON.stringify({ userId }),
    });
  }
}

export const apiService = new ApiService();