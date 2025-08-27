import { Router } from 'express';
import { UserController } from '../controllers/userController';
import { DataService } from '../services/dataService';

export function createUserRoutes(dataService: DataService): Router {
  const router = Router();
  const userController = new UserController(dataService);

  router.post('/', userController.createUser);

  return router;
}