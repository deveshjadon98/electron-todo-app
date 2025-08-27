import { v4 as uuidv4 } from 'uuid';
import { randomBytes } from 'crypto';
import { Collection } from 'mongodb';
import { User, Room, Todo, TodoState, STATE_TRANSITIONS } from '../types';
import { UserDocument, RoomDocument, TodoDocument, COLLECTIONS } from '../models';
import { dbConnection } from '../database/connection';

export class DataService {
  private cleanupInterval: NodeJS.Timeout;

  constructor() {
    // Clean up stale rooms every hour
    this.cleanupInterval = setInterval(() => {
      this.cleanupStaleRooms();
    }, 60 * 60 * 1000);
  }

  async dispose(): Promise<void> {
    clearInterval(this.cleanupInterval);
    await dbConnection.disconnect();
  }

  private getUsersCollection(): Collection<UserDocument> {
    return dbConnection.getDb().collection(COLLECTIONS.USERS);
  }

  private getRoomsCollection(): Collection<RoomDocument> {
    return dbConnection.getDb().collection(COLLECTIONS.ROOMS);
  }

  private getTodosCollection(): Collection<TodoDocument> {
    return dbConnection.getDb().collection(COLLECTIONS.TODOS);
  }

  generateRoomKey(): string {
    // Use crypto-secure random generation
    const bytes = randomBytes(4);
    return bytes.toString('hex').toUpperCase().substring(0, 8);
  }

  private async cleanupStaleRooms(): Promise<void> {
    try {
      const staleThreshold = new Date(Date.now() - 24 * 60 * 60 * 1000); // 24 hours
      const roomsCollection = this.getRoomsCollection();
      const todosCollection = this.getTodosCollection();
      
      // Find stale rooms
      const staleRooms = await roomsCollection.find({
        lastActivity: { $lt: staleThreshold }
      }).toArray();
      
      for (const room of staleRooms) {
        // Delete todos associated with stale room
        await todosCollection.deleteMany({ roomKey: room.key });
        // Delete the room
        await roomsCollection.deleteOne({ _id: room._id });
        console.log(`Cleaned up stale room: ${room.key}`);
      }
    } catch (error) {
      console.error('Error cleaning up stale rooms:', error);
    }
  }

  private async updateRoomActivity(roomKey: string): Promise<void> {
    try {
      await this.getRoomsCollection().updateOne(
        { key: roomKey },
        { $set: { lastActivity: new Date() } }
      );
    } catch (error) {
      console.error('Error updating room activity:', error);
    }
  }

  validateStateTransition(currentState: TodoState, newState: TodoState): boolean {
    return STATE_TRANSITIONS[currentState]?.includes(newState) || false;
  }

  // User operations
  async createUser(name?: string): Promise<User> {
    const userId = uuidv4();
    const user: User = {
      id: userId,
      name: name || `User-${userId.substring(0, 8)}`
    };
    
    const userDoc: UserDocument = {
      ...user,
      createdAt: new Date()
    };
    
    await this.getUsersCollection().insertOne(userDoc);
    return user;
  }

  async getUser(userId: string): Promise<User | null> {
    const userDoc = await this.getUsersCollection().findOne({ id: userId });
    if (!userDoc) return null;
    
    return {
      id: userDoc.id,
      name: userDoc.name
    };
  }

  async userExists(userId: string): Promise<boolean> {
    const count = await this.getUsersCollection().countDocuments({ id: userId });
    return count > 0;
  }

  // Room operations
  async createRoom(userId: string): Promise<{ roomKey: string; roomId: string } | null> {
    const userExists = await this.userExists(userId);
    if (!userExists) {
      return null;
    }

    const roomKey = this.generateRoomKey();
    const roomId = uuidv4();
    const roomDoc: RoomDocument = {
      id: roomId,
      key: roomKey,
      createdBy: userId,
      createdAt: new Date(),
      lastActivity: new Date()
    };
    
    await this.getRoomsCollection().insertOne(roomDoc);
    return { roomKey, roomId };
  }

  async getRoom(roomKey: string): Promise<Room | null> {
    const roomDoc = await this.getRoomsCollection().findOne({ key: roomKey });
    if (!roomDoc) return null;
    
    // Update activity asynchronously
    this.updateRoomActivity(roomKey);
    
    return {
      id: roomDoc.id,
      key: roomDoc.key,
      createdBy: roomDoc.createdBy,
      todos: [] // todos are fetched separately
    };
  }

  async roomExists(roomKey: string): Promise<boolean> {
    const count = await this.getRoomsCollection().countDocuments({ key: roomKey });
    return count > 0;
  }

  // Todo operations
  async createTodo(roomKey: string, title: string, userId: string): Promise<Todo | null> {
    const [roomExists, userExists] = await Promise.all([
      this.roomExists(roomKey),
      this.userExists(userId)
    ]);
    
    if (!roomExists || !userExists) {
      return null;
    }

    const todo: Todo = {
      id: uuidv4(),
      title,
      state: 'TODO',
      createdBy: userId,
      lastUpdated: new Date().toISOString()
    };

    const todoDoc: TodoDocument = {
      ...todo,
      roomKey
    };

    await this.getTodosCollection().insertOne(todoDoc);
    return todo;
  }

  async getTodos(roomKey: string): Promise<Todo[]> {
    const todoDocs = await this.getTodosCollection().find({ roomKey }).toArray();
    return todoDocs.map(doc => ({
      id: doc.id,
      title: doc.title,
      state: doc.state,
      createdBy: doc.createdBy,
      lastUpdated: doc.lastUpdated
    }));
  }

  async updateTodo(roomKey: string, todoId: string, newState: TodoState): Promise<Todo | null> {
    const todoDoc = await this.getTodosCollection().findOne({ id: todoId, roomKey });
    if (!todoDoc) {
      return null;
    }

    if (!this.validateStateTransition(todoDoc.state, newState)) {
      throw new Error('Invalid state transition');
    }

    const updatedTodo = {
      id: todoDoc.id,
      title: todoDoc.title,
      state: newState,
      createdBy: todoDoc.createdBy,
      lastUpdated: new Date().toISOString()
    };

    await this.getTodosCollection().updateOne(
      { id: todoId, roomKey },
      { 
        $set: { 
          state: newState, 
          lastUpdated: updatedTodo.lastUpdated 
        } 
      }
    );

    return updatedTodo;
  }

  async deleteTodo(roomKey: string, todoId: string, userId: string): Promise<boolean> {
    const todoDoc = await this.getTodosCollection().findOne({ id: todoId, roomKey });
    if (!todoDoc) {
      return false;
    }

    if (todoDoc.createdBy !== userId) {
      throw new Error('Only the creator can delete this todo');
    }

    const result = await this.getTodosCollection().deleteOne({ id: todoId, roomKey });
    return result.deletedCount > 0;
  }

  async getTodo(roomKey: string, todoId: string): Promise<Todo | null> {
    const todoDoc = await this.getTodosCollection().findOne({ id: todoId, roomKey });
    if (!todoDoc) return null;
    
    return {
      id: todoDoc.id,
      title: todoDoc.title,
      state: todoDoc.state,
      createdBy: todoDoc.createdBy,
      lastUpdated: todoDoc.lastUpdated
    };
  }
}