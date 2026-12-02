FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY backend/package*.json ./backend/
COPY frontend/package*.json ./frontend/

# Install dependencies
RUN npm install --prefix backend
RUN npm install --prefix frontend

# Build frontend
RUN npm run build --prefix frontend

# Copy app files
COPY . .

# Expose port
EXPOSE 3001

# Start backend
CMD ["node", "backend/server.js"]
