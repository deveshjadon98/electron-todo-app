import { Request, Response } from 'express';
import { DataService } from '../services/dataService';

interface AuthenticatedRequest extends Request {
  room?: any;
  user?: any;
  todo?: any;
}

export class RoomController {
  constructor(private dataService: DataService) {}

  createRoom = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { userId } = req.body;
      // User validation handled by middleware
      
      const result = await this.dataService.createRoom(userId);
      if (!result) {
        res.status(500).json({ error: 'Failed to create room' });
        return;
      }

      res.json(result);
    } catch (error) {
      console.error('Error creating room:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };

  joinRoom = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { roomKey } = req.params;
      // User and room validation handled by middleware

      res.json({ success: true, roomKey });
    } catch (error) {
      console.error('Error joining room:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };
}