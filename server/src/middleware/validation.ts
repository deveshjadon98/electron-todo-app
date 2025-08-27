import { Request, Response, NextFunction } from 'express';
import { DataService } from '../services/dataService';

interface AuthenticatedRequest extends Request {
  room?: any;
  user?: any;
  todo?: any;
}

export function createValidationMiddleware(dataService: DataService) {
  
  const validateUser = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.body.userId || req.params.userId;
      
      if (!userId) {
        res.status(400).json({ error: 'User ID is required' });
        return;
      }

      const userExists = await dataService.userExists(userId);
      if (!userExists) {
        res.status(400).json({ error: 'User not found' });
        return;
      }

      const user = await dataService.getUser(userId);
      req.user = user;
      next();
    } catch (error) {
      console.error('Error validating user:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };

  const validateRoom = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { roomKey } = req.params;
      
      if (!roomKey) {
        res.status(400).json({ error: 'Room key is required' });
        return;
      }

      const roomExists = await dataService.roomExists(roomKey);
      if (!roomExists) {
        res.status(404).json({ error: 'Room not found' });
        return;
      }

      const room = await dataService.getRoom(roomKey);
      req.room = room;
      next();
    } catch (error) {
      console.error('Error validating room:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };

  const validateTodo = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { roomKey, todoId } = req.params;
      
      if (!todoId) {
        res.status(400).json({ error: 'Todo ID is required' });
        return;
      }

      const todo = await dataService.getTodo(roomKey, todoId);
      if (!todo) {
        res.status(404).json({ error: 'Todo not found' });
        return;
      }

      req.todo = todo;
      next();
    } catch (error) {
      console.error('Error validating todo:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };

  const validateTodoOwnership = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { todo, user } = req;
      const userId = req.body.userId || user?.id;
      
      if (!todo || !userId) {
        res.status(400).json({ error: 'Missing todo or user information' });
        return;
      }

      if (todo.createdBy !== userId) {
        res.status(403).json({ error: 'Only the creator can perform this action' });
        return;
      }

      next();
    } catch (error) {
      console.error('Error validating todo ownership:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };

  return {
    validateUser,
    validateRoom,
    validateTodo,
    validateTodoOwnership
  };
}