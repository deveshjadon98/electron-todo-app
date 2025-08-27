import { Router } from 'express';
import { Server } from 'socket.io';
import { RoomController } from '../controllers/roomController';
import { TodoController } from '../controllers/todoController';
import { DataService } from '../services/dataService';
import { createValidationMiddleware } from '../middleware/validation';

export function createRoomRoutes(dataService: DataService, io: Server): Router {
  const router = Router();
  const roomController = new RoomController(dataService);
  const todoController = new TodoController(dataService, io);
  const { validateUser, validateRoom, validateTodo, validateTodoOwnership } = createValidationMiddleware(dataService);

  // Room routes
  router.post('/', validateUser, roomController.createRoom);
  router.post('/:roomKey/join', validateUser, validateRoom, roomController.joinRoom);

  // Todo routes within rooms
  router.get('/:roomKey/todos', validateRoom, todoController.getTodos);
  router.post('/:roomKey/todos', validateUser, validateRoom, todoController.createTodo);
  router.put('/:roomKey/todos/:todoId', validateRoom, validateTodo, todoController.updateTodo);
  router.delete('/:roomKey/todos/:todoId', validateUser, validateRoom, validateTodo, validateTodoOwnership, todoController.deleteTodo);

  return router;
}