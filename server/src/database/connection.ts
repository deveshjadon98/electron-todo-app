import { MongoClient, Db } from 'mongodb';

class DatabaseConnection {
  private client: MongoClient | null = null;
  private db: Db | null = null;
  private readonly connectionString: string;
  private readonly dbName: string;

  constructor() {
    this.connectionString = process.env.MONGODB_URL || 'mongodb://localhost:27017';
    this.dbName = process.env.DB_NAME || 'collaborative-todo';
  }

  async connect(): Promise<Db> {
    if (this.db) {
      return this.db;
    }

    try {
      console.log('Connecting to MongoDB...');
      this.client = new MongoClient(this.connectionString);
      await this.client.connect();
      
      this.db = this.client.db(this.dbName);
      
      // Test the connection
      await this.db.admin().ping();
      console.log(`Successfully connected to MongoDB database: ${this.dbName}`);
      
      // Create indexes for better performance
      await this.createIndexes();
      
      return this.db;
    } catch (error) {
      console.error('Failed to connect to MongoDB:', error);
      throw error;
    }
  }

  private async createIndexes(): Promise<void> {
    if (!this.db) return;

    try {
      // Create indexes for better query performance
      await this.db.collection('users').createIndex({ id: 1 }, { unique: true });
      await this.db.collection('rooms').createIndex({ key: 1 }, { unique: true });
      await this.db.collection('rooms').createIndex({ lastActivity: 1 });
      await this.db.collection('todos').createIndex({ id: 1 }, { unique: true });
      await this.db.collection('todos').createIndex({ roomKey: 1 });
      await this.db.collection('todos').createIndex({ createdBy: 1 });
      
      console.log('Database indexes created successfully');
    } catch (error) {
      console.error('Error creating indexes:', error);
    }
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.close();
      this.client = null;
      this.db = null;
      console.log('Disconnected from MongoDB');
    }
  }

  getDb(): Db {
    if (!this.db) {
      throw new Error('Database not connected. Call connect() first.');
    }
    return this.db;
  }

  isConnected(): boolean {
    return this.db !== null;
  }
}

// Export singleton instance
export const dbConnection = new DatabaseConnection();
export default dbConnection;