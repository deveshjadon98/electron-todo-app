import { Request, Response } from 'express';
import { Server } from 'socket.io';
import { DataService } from '../services/dataService';

interface AuthenticatedRequest extends Request {
  room?: any;
  user?: any;
  todo?: any;
}

export class TodoController {
  constructor(private dataService: DataService, private io: Server) {}

  getTodos = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { roomKey } = req.params;
      // Room validation is handled by middleware
      const todos = await this.dataService.getTodos(roomKey);
      res.json(todos);
    } catch (error) {
      console.error('Error getting todos:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };

  createTodo = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { roomKey } = req.params;
      const { title, userId } = req.body;
      // Room and user validation handled by middleware

      const todo = await this.dataService.createTodo(roomKey, title, userId);
      if (!todo) {
        res.status(500).json({ error: 'Failed to create todo' });
        return;
      }

      this.io.to(roomKey).emit('todoAdded', todo);
      res.json(todo);
    } catch (error) {
      console.error('Error creating todo:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };

  updateTodo = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { roomKey, todoId } = req.params;
      const { newState } = req.body;
      // Room and todo validation handled by middleware

      try {
        const updatedTodo = await this.dataService.updateTodo(roomKey, todoId, newState);
        if (!updatedTodo) {
          res.status(500).json({ error: 'Failed to update todo' });
          return;
        }

        this.io.to(roomKey).emit('todoUpdated', updatedTodo);
        res.json(updatedTodo);
      } catch (error) {
        if (error instanceof Error && error.message === 'Invalid state transition') {
          res.status(400).json({ error: 'Invalid state transition' });
          return;
        }
        throw error;
      }
    } catch (error) {
      console.error('Error updating todo:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };

  deleteTodo = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { roomKey, todoId } = req.params;
      const { userId } = req.body;
      // Room, todo, and ownership validation handled by middleware

      const success = await this.dataService.deleteTodo(roomKey, todoId, userId);
      if (!success) {
        res.status(500).json({ error: 'Failed to delete todo' });
        return;
      }

      this.io.to(roomKey).emit('todoDeleted', todoId);
      res.json({ success: true });
    } catch (error) {
      console.error('Error deleting todo:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };
}