import { DataService } from './dataService';
import { TodoState } from '../types';
import { UserDocument, RoomDocument, TodoDocument } from '../models';

// Mock the entire database connection module
jest.mock('../database/connection', () => {
  const mockCollection = {
    insertOne: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    countDocuments: jest.fn(),
    updateOne: jest.fn(),
    deleteOne: jest.fn(),
    deleteMany: jest.fn()
  };

  const mockDb = {
    collection: jest.fn().mockReturnValue(mockCollection)
  };

  return {
    dbConnection: {
      getDb: jest.fn().mockReturnValue(mockDb),
      disconnect: jest.fn().mockResolvedValue(undefined)
    }
  };
});

describe('DataService', () => {
  let dataService: DataService;
  let mockCollection: any;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Get access to the mocked collection
    const { dbConnection } = require('../database/connection');
    mockCollection = dbConnection.getDb().collection();
    
    dataService = new DataService();
  });

  afterAll(async () => {
    await dataService.dispose();
  });

  describe('Room key generation', () => {
    it('should generate 6-character crypto-secure room keys', () => {
      const roomKey1 = dataService.generateRoomKey();
      const roomKey2 = dataService.generateRoomKey();

      expect(roomKey1).toHaveLength(6);
      expect(roomKey2).toHaveLength(6);
      expect(roomKey1).toMatch(/^[A-F0-9]{6}$/);
      expect(roomKey2).toMatch(/^[A-F0-9]{6}$/);
      expect(roomKey1).not.toBe(roomKey2); // Should be unique
    });

    it('should generate collision-resistant keys', () => {
      const keys = new Set();
      for (let i = 0; i < 100; i++) {
        keys.add(dataService.generateRoomKey());
      }
      expect(keys.size).toBe(100); // All keys should be unique
    });
  });

  describe('State transition validation', () => {
    const validTransitions: Array<[TodoState, TodoState]> = [
      ['TODO', 'ONGOING'],
      ['ONGOING', 'DONE'],
      ['ONGOING', 'TODO'],
      ['DONE', 'ONGOING']
    ];

    const invalidTransitions: Array<[TodoState, TodoState]> = [
      ['TODO', 'DONE'],
      ['DONE', 'TODO']
    ];

    validTransitions.forEach(([from, to]) => {
      it(`should allow transition from ${from} to ${to}`, () => {
        expect(dataService.validateStateTransition(from, to)).toBe(true);
      });
    });

    invalidTransitions.forEach(([from, to]) => {
      it(`should reject transition from ${from} to ${to}`, () => {
        expect(dataService.validateStateTransition(from, to)).toBe(false);
      });
    });
  });

  describe('User operations', () => {
    it('should create user with provided name', async () => {
      mockCollection.insertOne.mockResolvedValue({ insertedId: 'mock-id' });
      
      const user = await dataService.createUser('John Doe');
      
      expect(user.id).toBeDefined();
      expect(user.name).toBe('John Doe');
      expect(typeof user.id).toBe('string');
      expect(user.id).toMatch(/^[a-f0-9-]{36}$/); // UUID format
      expect(mockCollection.insertOne).toHaveBeenCalledWith(
        expect.objectContaining({
          id: user.id,
          name: 'John Doe',
          createdAt: expect.any(Date)
        })
      );
    });

    it('should create user with generated name when none provided', async () => {
      mockCollection.insertOne.mockResolvedValue({ insertedId: 'mock-id' });
      
      const user = await dataService.createUser();
      
      expect(user.id).toBeDefined();
      expect(user.name).toMatch(/^User-[a-f0-9]{8}$/);
      expect(mockCollection.insertOne).toHaveBeenCalled();
    });

    it('should create unique user IDs', async () => {
      mockCollection.insertOne.mockResolvedValue({ insertedId: 'mock-id' });
      
      const user1 = await dataService.createUser('User 1');
      const user2 = await dataService.createUser('User 2');
      
      expect(user1.id).not.toBe(user2.id);
    });

    it('should get user by ID', async () => {
      const mockUserDoc: UserDocument = {
        id: 'user-123',
        name: 'John Doe',
        createdAt: new Date()
      };
      mockCollection.findOne.mockResolvedValue(mockUserDoc);
      
      const user = await dataService.getUser('user-123');
      
      expect(user).toEqual({
        id: 'user-123',
        name: 'John Doe'
      });
      expect(mockCollection.findOne).toHaveBeenCalledWith({ id: 'user-123' });
    });

    it('should return null when user not found', async () => {
      mockCollection.findOne.mockResolvedValue(null);
      
      const user = await dataService.getUser('non-existent');
      
      expect(user).toBeNull();
    });

    it('should check if user exists', async () => {
      mockCollection.countDocuments.mockResolvedValue(1);
      
      const exists = await dataService.userExists('user-123');
      
      expect(exists).toBe(true);
      expect(mockCollection.countDocuments).toHaveBeenCalledWith({ id: 'user-123' });
    });
  });

  describe('Crypto security', () => {
    it('should use crypto.randomBytes for room key generation', () => {
      // Mock crypto module to verify it's being used
      const crypto = require('crypto');
      const originalRandomBytes = crypto.randomBytes;
      const mockRandomBytes = jest.fn().mockReturnValue(Buffer.from([0x12, 0x34, 0xAB]));
      crypto.randomBytes = mockRandomBytes;

      const roomKey = dataService.generateRoomKey();
      
      expect(mockRandomBytes).toHaveBeenCalledWith(3);
      expect(roomKey).toBe('1234AB');
      
      // Restore original function
      crypto.randomBytes = originalRandomBytes;
    });
  });

  describe('Room operations', () => {
    it('should create room for valid user', async () => {
      mockCollection.countDocuments.mockResolvedValue(1); // user exists
      mockCollection.insertOne.mockResolvedValue({ insertedId: 'room-id' });
      
      const result = await dataService.createRoom('user-123');
      
      expect(result).toEqual({
        roomKey: expect.stringMatching(/^[A-F0-9]{6}$/),
        roomId: expect.stringMatching(/^[a-f0-9-]{36}$/)
      });
      expect(mockCollection.insertOne).toHaveBeenCalledWith(
        expect.objectContaining({
          key: result?.roomKey,
          createdBy: 'user-123',
          createdAt: expect.any(Date),
          lastActivity: expect.any(Date)
        })
      );
    });

    it('should return null for invalid user', async () => {
      mockCollection.countDocuments.mockResolvedValue(0); // user does not exist
      
      const result = await dataService.createRoom('invalid-user');
      
      expect(result).toBeNull();
    });

    it('should get room by key', async () => {
      const mockRoomDoc: RoomDocument = {
        id: 'room-123',
        key: 'ABC12345',
        createdBy: 'user-123',
        createdAt: new Date(),
        lastActivity: new Date()
      };
      mockCollection.findOne.mockResolvedValue(mockRoomDoc);
      
      const room = await dataService.getRoom('ABC12345');
      
      expect(room).toEqual({
        id: 'room-123',
        key: 'ABC12345',
        createdBy: 'user-123',
        todos: []
      });
    });

    it('should check if room exists', async () => {
      mockCollection.countDocuments.mockResolvedValue(1);
      
      const exists = await dataService.roomExists('ABC12345');
      
      expect(exists).toBe(true);
      expect(mockCollection.countDocuments).toHaveBeenCalledWith({ key: 'ABC12345' });
    });
  });

  describe('Todo operations', () => {
    beforeEach(() => {
      mockCollection.countDocuments.mockImplementation((query: any) => {
        // Mock room and user existence
        if (query.key || query.id) return Promise.resolve(1);
        return Promise.resolve(0);
      });
    });

    it('should create todo for valid room and user', async () => {
      mockCollection.insertOne.mockResolvedValue({ insertedId: 'todo-id' });
      
      const todo = await dataService.createTodo('ABC12345', 'Test Todo', 'user-123');
      
      expect(todo).toEqual({
        id: expect.stringMatching(/^[a-f0-9-]{36}$/),
        title: 'Test Todo',
        state: 'TODO',
        createdBy: 'user-123',
        lastUpdated: expect.any(String)
      });
      expect(mockCollection.insertOne).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Test Todo',
          state: 'TODO',
          createdBy: 'user-123',
          roomKey: 'ABC12345'
        })
      );
    });

    it('should return null for invalid room or user', async () => {
      mockCollection.countDocuments.mockResolvedValue(0); // invalid
      
      const todo = await dataService.createTodo('INVALID', 'Test Todo', 'invalid-user');
      
      expect(todo).toBeNull();
    });

    it('should get todos for room', async () => {
      const mockTodoDocs: TodoDocument[] = [
        {
          id: 'todo-1',
          title: 'Todo 1',
          state: 'TODO',
          createdBy: 'user-123',
          lastUpdated: '2023-01-01T00:00:00.000Z',
          roomKey: 'ABC12345'
        }
      ];
      mockCollection.find.mockReturnValue({
        toArray: jest.fn().mockResolvedValue(mockTodoDocs)
      });
      
      const todos = await dataService.getTodos('ABC12345');
      
      expect(todos).toEqual([
        {
          id: 'todo-1',
          title: 'Todo 1',
          state: 'TODO',
          createdBy: 'user-123',
          lastUpdated: '2023-01-01T00:00:00.000Z'
        }
      ]);
    });

    it('should update todo with valid transition', async () => {
      const mockTodoDoc: TodoDocument = {
        id: 'todo-123',
        title: 'Test Todo',
        state: 'TODO',
        createdBy: 'user-123',
        lastUpdated: '2023-01-01T00:00:00.000Z',
        roomKey: 'ABC12345'
      };
      mockCollection.findOne.mockResolvedValue(mockTodoDoc);
      mockCollection.updateOne.mockResolvedValue({ modifiedCount: 1 });
      
      const updatedTodo = await dataService.updateTodo('ABC12345', 'todo-123', 'ONGOING');
      
      expect(updatedTodo).toEqual({
        id: 'todo-123',
        title: 'Test Todo',
        state: 'ONGOING',
        createdBy: 'user-123',
        lastUpdated: expect.any(String)
      });
      expect(mockCollection.updateOne).toHaveBeenCalledWith(
        { id: 'todo-123', roomKey: 'ABC12345' },
        { $set: { state: 'ONGOING', lastUpdated: expect.any(String) } }
      );
    });

    it('should throw error for invalid state transition', async () => {
      const mockTodoDoc: TodoDocument = {
        id: 'todo-123',
        title: 'Test Todo',
        state: 'TODO',
        createdBy: 'user-123',
        lastUpdated: '2023-01-01T00:00:00.000Z',
        roomKey: 'ABC12345'
      };
      mockCollection.findOne.mockResolvedValue(mockTodoDoc);
      
      await expect(dataService.updateTodo('ABC12345', 'todo-123', 'DONE'))
        .rejects.toThrow('Invalid state transition');
    });

    it('should delete todo by creator', async () => {
      const mockTodoDoc: TodoDocument = {
        id: 'todo-123',
        title: 'Test Todo',
        state: 'TODO',
        createdBy: 'user-123',
        lastUpdated: '2023-01-01T00:00:00.000Z',
        roomKey: 'ABC12345'
      };
      mockCollection.findOne.mockResolvedValue(mockTodoDoc);
      mockCollection.deleteOne.mockResolvedValue({ deletedCount: 1 });
      
      const result = await dataService.deleteTodo('ABC12345', 'todo-123', 'user-123');
      
      expect(result).toBe(true);
      expect(mockCollection.deleteOne).toHaveBeenCalledWith({
        id: 'todo-123',
        roomKey: 'ABC12345'
      });
    });

    it('should throw error when non-creator tries to delete', async () => {
      const mockTodoDoc: TodoDocument = {
        id: 'todo-123',
        title: 'Test Todo',
        state: 'TODO',
        createdBy: 'user-123',
        lastUpdated: '2023-01-01T00:00:00.000Z',
        roomKey: 'ABC12345'
      };
      mockCollection.findOne.mockResolvedValue(mockTodoDoc);
      
      await expect(dataService.deleteTodo('ABC12345', 'todo-123', 'different-user'))
        .rejects.toThrow('Only the creator can delete this todo');
    });
  });

  describe('Memory cleanup', () => {
    it('should have dispose method for cleanup', async () => {
      expect(typeof dataService.dispose).toBe('function');
      await expect(dataService.dispose()).resolves.not.toThrow();
    });
  });
});