# Collaborative TODO Application

A high-performance, real-time collaborative TODO list application with MongoDB persistence, built using Node.js/Express server and Electron desktop client.

## Features

- **Three TODO States**: TODO → ONGOING → DONE with sequential transitions
- **Real-time Collaboration**: Multiple users can work on the same TODO list
- **Room-based System**: Join existing lists with a shared key or create new ones
- **Cross-platform**: Runs on Mac and Windows via Electron
- **User Management**: Automatic user creation on first launch
- **Real-time Sync**: Changes are instantly synchronized across all connected clients
- **MongoDB Persistence**: All data persists with automatic cleanup and performance optimization
- **Performance Optimized**: O(1) database operations, React optimizations, and crypto-secure room keys

## Project Structure

```
my-todo/
├── server/              # REST API server (TypeScript)
│   ├── src/
│   │   ├── controllers/ # Request handlers
│   │   │   ├── roomController.ts
│   │   │   ├── todoController.ts
│   │   │   └── userController.ts
│   │   ├── database/    # MongoDB connection
│   │   │   └── connection.ts
│   │   ├── middleware/  # Validation middleware
│   │   │   └── validation.ts
│   │   ├── models/      # MongoDB models
│   │   │   └── index.ts
│   │   ├── routes/      # Express routes
│   │   │   ├── rooms.ts
│   │   │   └── users.ts
│   │   ├── services/    # Business logic
│   │   │   └── dataService.ts
│   │   ├── types/       # TypeScript definitions
│   │   │   └── index.ts
│   │   ├── server.ts    # Main server file
│   │   └── server.test.ts
│   ├── dist/            # Compiled JavaScript (generated)
│   ├── jest.config.js   # Jest configuration
│   ├── tsconfig.json    # TypeScript configuration
│   └── package.json     # Server dependencies
├── client/              # Electron + React desktop app
│   ├── src/
│   │   ├── components/  # React components with CSS
│   │   │   ├── TodoColumn.tsx/.css
│   │   │   ├── TodoItem.tsx/.css
│   │   │   ├── TodoScreen.tsx/.css
│   │   │   └── WelcomeScreen.tsx/.css
│   │   ├── hooks/       # Custom React hooks
│   │   │   └── useAppReducer.ts
│   │   ├── services/    # API and socket services
│   │   │   ├── api.ts
│   │   │   └── socket.ts
│   │   ├── types/       # TypeScript definitions
│   │   │   └── index.ts
│   │   ├── App.tsx      # Main App component
│   │   ├── App.css      # Global styles
│   │   └── index.tsx    # React entry point
│   ├── build/           # React build output (generated)
│   ├── public/          # Static assets
│   ├── main.js          # Electron main process
│   ├── preload.js       # Electron preload script
│   ├── tsconfig.json    # TypeScript configuration
│   └── package.json     # Client dependencies
├── package.json         # Root package with yarn scripts
├── build.sh             # Build script
└── README.md            # This file
```

## Quick Start

### Prerequisites
- **Node.js (v16 or higher)** - Required for running the application
- **Yarn package manager** - For dependency management
- **MongoDB** - For data persistence (Community Edition recommended)
  - macOS: `brew tap mongodb/brew && brew install mongodb-community`
  - Ubuntu/Debian: Follow [MongoDB installation guide](https://docs.mongodb.com/manual/tutorial/install-mongodb-on-ubuntu/)
  - Windows: Download from [MongoDB Downloads](https://www.mongodb.com/try/download/community)

### Installation & Setup

1. **Install MongoDB and start the service**:
   ```bash
   # macOS with Homebrew
   brew tap mongodb/brew
   brew install mongodb-community
   brew services start mongodb/brew/mongodb-community
   
   # Linux (Ubuntu/Debian)
   sudo systemctl start mongod
   
   # Windows - Start MongoDB from Services or Command Line
   net start MongoDB
   ```

2. **Clone/Download the project**

3. **Install dependencies and build**:
   ```bash
   ./build.sh
   ```
   Or manually:
   ```bash
   yarn setup
   ```

### Running the Application

**Option 1: Development mode (recommended)**
```bash
yarn dev
```

**Option 2: Production mode**
```bash
yarn start
```

**Option 3: Start components separately**
```bash
# Terminal 1 - Start server
yarn dev-server

# Terminal 2 - Start client
yarn dev-client
```

The server runs on `http://localhost:3001` (connecting to MongoDB on default port 27017) and the Electron app will launch automatically.

## How to Use

### First Time Setup
1. Launch the application
2. Enter your name
3. Choose to either:
   - **Create New TODO List**: Generates a room key you can share
   - **Join Existing List**: Enter a room key shared by someone else

### Managing TODOs
- **Add TODO**: Click "Add Todo" button to open modal, type task, and submit
- **Change State**: Click the state transition buttons (TODO → ONGOING → DONE)
- **Delete TODO**: Only the creator can delete their TODOs (with confirmation)
- **Copy Room Key**: Click the room key to copy to clipboard (shows subtle notification)
- **Auto-scroll**: Newly added TODOs automatically scroll into view
- **Real-time Updates**: All changes sync instantly across connected users

### State Transitions
TODOs follow a strict sequential flow:
- `TODO` → `ONGOING`
- `ONGOING` → `DONE` or `TODO`
- `DONE` → `ONGOING`

Direct transitions (e.g., TODO → DONE) are not allowed.

## API Endpoints

### Users
- `POST /api/users` - Create a new user

### Rooms
- `POST /api/rooms` - Create a new room
- `POST /api/rooms/:roomKey/join` - Join existing room

### TODOs
- `GET /api/rooms/:roomKey/todos` - Get all TODOs in room
- `POST /api/rooms/:roomKey/todos` - Create new TODO
- `PUT /api/rooms/:roomKey/todos/:todoId` - Update TODO state
- `DELETE /api/rooms/:roomKey/todos/:todoId` - Delete TODO

## Testing

Run all tests:
```bash
yarn test-all
```

Or test individually:
```bash
# Server tests
cd server && yarn test

# Client tests
cd client && yarn test
```

## Building for Distribution

Build the client for distribution:
```bash
yarn build-client
```

This creates platform-specific installers in `client/dist/`.

## Architecture

### Server
- **Node.js** with **TypeScript** for type safety and better development experience
- **Express.js** REST API with typed request/response handling
- **MongoDB** with optimized indexes for fast O(1) operations
- **Socket.io** for real-time communication
- **Validation Middleware** for centralized request validation and security
- **Crypto-secure Room Keys** using Node.js `crypto.randomBytes()`
- **Automatic Cleanup** of stale rooms older than 24 hours
- **Graceful Shutdown** with proper database connection cleanup
- **CORS enabled** for cross-origin requests
- **Jest** with **ts-jest** for testing

### Client
- **Electron** for cross-platform desktop app
- **React 18** with **TypeScript** and performance optimizations:
  - `useReducer` for centralized state management
  - `React.memo` to prevent unnecessary re-renders
  - `useMemo` and `useCallback` for expensive operations
  - `useLayoutEffect` with `requestAnimationFrame` for smooth animations
- **Component-scoped CSS** with Todoist-inspired design
- **Modal-based interactions** with progressive user onboarding
- **Socket.io-client** for real-time updates
- **React Testing Library** for component testing
- **Responsive design** optimized for desktop and mobile

### Real-time Communication
- WebSocket connections via Socket.io
- Room-based message broadcasting
- Automatic reconnection handling

## Database Configuration

### MongoDB Connection
By default, the application connects to `mongodb://localhost:27017` with database name `collaborative-todo`. 

To customize:
```bash
# Environment variables
export MONGODB_URL="mongodb://your-mongo-host:27017"
export DB_NAME="your-database-name"
```

### Database Schema
- **users**: `{ id, name, createdAt }`
- **rooms**: `{ id, key, createdBy, createdAt, lastActivity }`
- **todos**: `{ id, title, state, createdBy, lastUpdated, roomKey }`

## Customization

### Styling
Modify component-specific CSS files in `client/src/components/` to customize the appearance.

## Troubleshooting

### Server won't start
- **MongoDB not running**: `brew services start mongodb/brew/mongodb-community` (macOS)
- **Port 3001 in use**: `lsof -ti:3001 | xargs kill -9`
- **Node.js version**: Ensure v16+ with `node --version`
- **Database connection**: Check MongoDB logs for connection issues

### Client connection issues
- **Server not running**: Verify server is running on localhost:3001
- **WebSocket blocked**: Check firewall settings for WebSocket connections
- **CORS issues**: Ensure server CORS is configured correctly

### Database issues
- **Connection timeout**: Check MongoDB service status
- **Permission errors**: Ensure MongoDB has proper file permissions
- **Disk space**: Verify sufficient disk space for MongoDB data

### Build issues
- **Clear caches**: `rm -rf node_modules && yarn setup`
- **TypeScript errors**: `yarn build` to check for compilation errors
- **MongoDB driver**: Ensure @types/mongodb is compatible with mongodb version