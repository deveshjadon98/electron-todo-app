import { DataService } from './dataService';
import { TodoState } from '../types';

describe('DataService', () => {
  let dataService: DataService;
  let userId: string;
  let roomKey: string;

  beforeEach(() => {
    dataService = new DataService();
    const user = dataService.createUser('Test User');
    userId = user.id;
    
    const room = dataService.createRoom(userId);
    if (room) {
      roomKey = room.roomKey;
    }
  });

  describe('User operations', () => {
    it('should create user with provided name', () => {
      const user = dataService.createUser('John Doe');
      
      expect(user.id).toBeDefined();
      expect(user.name).toBe('John Doe');
      expect(dataService.userExists(user.id)).toBe(true);
    });

    it('should create user with generated name when none provided', () => {
      const user = dataService.createUser();
      
      expect(user.id).toBeDefined();
      expect(user.name).toMatch(/^User-[a-zA-Z0-9]{8}$/);
    });

    it('should get existing user', () => {
      const user = dataService.createUser('Jane Doe');
      const retrievedUser = dataService.getUser(user.id);
      
      expect(retrievedUser).toEqual(user);
    });

    it('should return undefined for non-existent user', () => {
      const user = dataService.getUser('non-existent-id');
      expect(user).toBeUndefined();
    });
  });

  describe('Room operations', () => {
    it('should create room with valid user', () => {
      const newUser = dataService.createUser('Room Creator');
      const room = dataService.createRoom(newUser.id);
      
      expect(room).not.toBeNull();
      expect(room!.roomKey).toMatch(/^[A-Z0-9]{6}$/);
      expect(room!.roomId).toBeDefined();
      expect(dataService.roomExists(room!.roomKey)).toBe(true);
    });

    it('should fail to create room with invalid user', () => {
      const room = dataService.createRoom('invalid-user-id');
      expect(room).toBeNull();
    });

    it('should generate unique room keys', () => {
      const user = dataService.createUser('Test');
      const room1 = dataService.createRoom(user.id);
      const room2 = dataService.createRoom(user.id);
      
      expect(room1!.roomKey).not.toBe(room2!.roomKey);
    });

    it('should get existing room', () => {
      const room = dataService.getRoom(roomKey);
      
      expect(room).toBeDefined();
      expect(room!.key).toBe(roomKey);
      expect(room!.createdBy).toBe(userId);
    });
  });

  describe('Todo operations', () => {
    let todoId: string;

    beforeEach(() => {
      const todo = dataService.createTodo(roomKey, 'Test Todo', userId);
      if (todo) {
        todoId = todo.id;
      }
    });

    it('should create todo in existing room', () => {
      const todo = dataService.createTodo(roomKey, 'New Todo', userId);
      
      expect(todo).not.toBeNull();
      expect(todo!.title).toBe('New Todo');
      expect(todo!.state).toBe('TODO');
      expect(todo!.createdBy).toBe(userId);
      expect(todo!.lastUpdated).toBeDefined();
    });

    it('should fail to create todo in non-existent room', () => {
      const todo = dataService.createTodo('INVALID', 'Test', userId);
      expect(todo).toBeNull();
    });

    it('should fail to create todo with invalid user', () => {
      const todo = dataService.createTodo(roomKey, 'Test', 'invalid');
      expect(todo).toBeNull();
    });

    it('should get todos from room', () => {
      const todos = dataService.getTodos(roomKey);
      
      expect(todos).toHaveLength(1);
      expect(todos[0].id).toBe(todoId);
    });

    it('should return empty array for non-existent room', () => {
      const todos = dataService.getTodos('INVALID');
      expect(todos).toEqual([]);
    });

    it('should update todo state with valid transition', () => {
      const updatedTodo = dataService.updateTodo(roomKey, todoId, 'ONGOING');
      
      expect(updatedTodo).not.toBeNull();
      expect(updatedTodo!.state).toBe('ONGOING');
      expect(updatedTodo!.id).toBe(todoId);
    });

    it('should fail to update with invalid transition', () => {
      expect(() => {
        dataService.updateTodo(roomKey, todoId, 'DONE');
      }).toThrow('Invalid state transition');
    });

    it('should delete todo by creator', () => {
      const success = dataService.deleteTodo(roomKey, todoId, userId);
      
      expect(success).toBe(true);
      expect(dataService.getTodos(roomKey)).toHaveLength(0);
    });

    it('should fail to delete todo by non-creator', () => {
      const otherUser = dataService.createUser('Other User');
      
      expect(() => {
        dataService.deleteTodo(roomKey, todoId, otherUser.id);
      }).toThrow('Only the creator can delete this todo');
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
});