#!/bin/bash

echo "Building Collaborative TODO Application..."

# Install dependencies
echo "Installing dependencies..."
yarn install
cd server && yarn install
cd ../client && yarn install
cd ..

# Build server TypeScript
echo "Building server..."
cd server && yarn build
cd ..

# Build client React app
echo "Building client application..."
cd client && yarn build-react
cd ..

echo "Build completed successfully!"
echo ""
echo "To start the application:"
echo "  yarn start    - Start both server and client"
echo "  yarn dev  - Start in development mode"