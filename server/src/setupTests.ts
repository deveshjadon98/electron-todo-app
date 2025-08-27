import { MongoMemoryServer } from 'mongodb-memory-server';
import { dbConnection } from './database/connection';

let mongod: MongoMemoryServer;

beforeAll(async () => {
  // Start in-memory MongoDB instance
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  
  // Set environment variables for test database
  process.env.MONGODB_URL = uri;
  process.env.DB_NAME = 'test-db';
  
  // Connect to the test database
  await dbConnection.connect();
});

afterAll(async () => {
  // Clean up
  if (dbConnection.isConnected()) {
    await dbConnection.disconnect();
  }
  
  if (mongod) {
    await mongod.stop();
  }
});