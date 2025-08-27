import { ObjectId } from 'mongodb';

// MongoDB document interfaces
export interface UserDocument {
  _id?: ObjectId;
  id: string;
  name: string;
  createdAt: Date;
}

export interface TodoDocument {
  _id?: ObjectId;
  id: string;
  title: string;
  state: 'TODO' | 'ONGOING' | 'DONE';
  createdBy: string;
  lastUpdated: string;
  roomKey: string;
}

export interface RoomDocument {
  _id?: ObjectId;
  id: string;
  key: string;
  createdBy: string;
  createdAt: Date;
  lastActivity: Date;
}

// Collection names
export const COLLECTIONS = {
  USERS: 'users',
  TODOS: 'todos',
  ROOMS: 'rooms'
} as const;