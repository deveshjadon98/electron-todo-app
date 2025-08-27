import { Request, Response } from 'express';
import { DataService } from '../services/dataService';

export class UserController {
  constructor(private dataService: DataService) {}

  createUser = async (req: Request, res: Response): Promise<void> => {
    try {
      const { name } = req.body;
      const user = await this.dataService.createUser(name);
      res.json(user);
    } catch (error) {
      console.error('Error creating user:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };
}