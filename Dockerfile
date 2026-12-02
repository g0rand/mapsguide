FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY backend/package*.json ./backend/
COPY frontend/package*.json ./frontend/

# Install dependencies
RUN npm install --prefix backend
RUN npm install --prefix frontend

# Copy app files and build frontend
COPY . .
RUN npm run build --prefix frontend

# Expose port
EXPOSE 3001

# Start backend
CMD ["node", "backend/server.js"]
