import request from 'supertest';
import { app } from './server';
import { User } from './types';

describe('TODO API', () => {
  let userId: string;
  let roomKey: string;

  beforeAll(async () => {
    const userResponse = await request(app)
      .post('/api/users')
      .send({ name: 'Test User' });
    
    const user: User = userResponse.body;
    userId = user.id;

    const roomResponse = await request(app)
      .post('/api/rooms')
      .send({ userId });
    
    const roomData = roomResponse.body;
    roomKey = roomData.roomKey;
  });

  describe('POST /api/users', () => {
    it('should create a new user with provided name', async () => {
      const response = await request(app)
        .post('/api/users')
        .send({ name: 'John Doe' })
        .expect(200);

      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe('John Doe');
      expect(typeof response.body.id).toBe('string');
    });

    it('should create a user with generated name when no name provided', async () => {
      const response = await request(app)
        .post('/api/users')
        .send({})
        .expect(200);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('name');
      expect(response.body.name).toMatch(/^User-[a-zA-Z0-9]{8}$/);
    });
  });

  describe('POST /api/rooms', () => {
    it('should create a new room', async () => {
      const response = await request(app)
        .post('/api/rooms')
        .send({ userId })
        .expect(200);

      expect(response.body).toHaveProperty('roomKey');
      expect(response.body).toHaveProperty('roomId');
      expect(typeof response.body.roomKey).toBe('string');
      expect(response.body.roomKey).toMatch(/^[A-Z0-9]{6}$/);
    });

    it('should fail with invalid user', async () => {
      const response = await request(app)
        .post('/api/rooms')
        .send({ userId: 'invalid-user-id' })
        .expect(400);

      expect(response.body.error).toBe('User not found');
    });
  });

  describe('POST /api/rooms/:roomKey/join', () => {
    it('should join existing room', async () => {
      const response = await request(app)
        .post(`/api/rooms/${roomKey}/join`)
        .send({ userId })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.roomKey).toBe(roomKey);
    });

    it('should fail with invalid room key', async () => {
      const response = await request(app)
        .post('/api/rooms/INVALID/join')
        .send({ userId })
        .expect(404);

      expect(response.body.error).toBe('Room not found');
    });

    it('should fail with invalid user', async () => {
      const response = await request(app)
        .post(`/api/rooms/${roomKey}/join`)
        .send({ userId: 'invalid-user-id' })
        .expect(400);

      expect(response.body.error).toBe('User not found');
    });
  });

  describe('TODO operations', () => {
    let todoId: string;

    it('should create a new todo', async () => {
      const response = await request(app)
        .post(`/api/rooms/${roomKey}/todos`)
        .send({ title: 'Test Todo', userId })
        .expect(200);

      todoId = response.body.id;
      expect(response.body.title).toBe('Test Todo');
      expect(response.body.state).toBe('TODO');
      expect(response.body.createdBy).toBe(userId);
      expect(response.body).toHaveProperty('lastUpdated');
    });

    it('should fail to create todo with invalid room', async () => {
      await request(app)
        .post('/api/rooms/INVALID/todos')
        .send({ title: 'Test Todo', userId })
        .expect(404);
    });

    it('should fail to create todo with invalid user', async () => {
      await request(app)
        .post(`/api/rooms/${roomKey}/todos`)
        .send({ title: 'Test Todo', userId: 'invalid' })
        .expect(400);
    });

    it('should get all todos in room', async () => {
      const response = await request(app)
        .get(`/api/rooms/${roomKey}/todos`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(1);
      expect(response.body[0].id).toBe(todoId);
    });

    it('should update todo state with valid transition', async () => {
      const response = await request(app)
        .put(`/api/rooms/${roomKey}/todos/${todoId}`)
        .send({ newState: 'ONGOING', userId })
        .expect(200);

      expect(response.body.state).toBe('ONGOING');
      expect(response.body.id).toBe(todoId);
    });

    it('should fail with invalid state transition', async () => {
      // First move to DONE
      await request(app)
        .put(`/api/rooms/${roomKey}/todos/${todoId}`)
        .send({ newState: 'DONE', userId })
        .expect(200);

      // Try to move directly to TODO (invalid transition)
      const response = await request(app)
        .put(`/api/rooms/${roomKey}/todos/${todoId}`)
        .send({ newState: 'TODO', userId })
        .expect(400);

      expect(response.body.error).toBe('Invalid state transition');
    });

    it('should delete todo by creator', async () => {
      const response = await request(app)
        .delete(`/api/rooms/${roomKey}/todos/${todoId}`)
        .send({ userId })
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify todo is deleted
      const todosResponse = await request(app)
        .get(`/api/rooms/${roomKey}/todos`)
        .expect(200);

      expect(todosResponse.body.length).toBe(0);
    });

    it('should fail to delete non-existent todo', async () => {
      await request(app)
        .delete(`/api/rooms/${roomKey}/todos/non-existent`)
        .send({ userId })
        .expect(404);
    });
  });

  describe('Health check', () => {
    it('should return server status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body.status).toBe('OK');
      expect(response.body).toHaveProperty('timestamp');
    });
  });
});