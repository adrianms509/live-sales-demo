# Multi-stage Dockerfile for Hornbach Real-Time Sales Dashboard
# Stage 1: Build the frontend
FROM node:18-alpine AS frontend-builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Accept build-time configuration for Vite
ARG VITE_FABRIC_ENDPOINT
ARG VITE_FABRIC_DATABASE
ARG VITE_APP_NAME
ARG VITE_APP_VERSION

# Expose as environment variables for the build step
ENV VITE_FABRIC_ENDPOINT=${VITE_FABRIC_ENDPOINT}
ENV VITE_FABRIC_DATABASE=${VITE_FABRIC_DATABASE}
ENV VITE_APP_NAME=${VITE_APP_NAME}
ENV VITE_APP_VERSION=${VITE_APP_VERSION}

# Install all dependencies (including devDependencies for build)
RUN npm ci

# Copy source code
COPY . .

# Build the frontend
RUN npm run build

# Stage 2: Production image
FROM node:18-alpine AS production

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install only production dependencies
RUN npm ci --omit=dev

# Copy server code
COPY server ./server

# Copy built frontend from builder stage
COPY --from=frontend-builder /app/dist ./dist

# Create a non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 && \
    chown -R nodejs:nodejs /app

# Switch to non-root user
USER nodejs

# Expose the port (Container Apps will set this via environment variable)
EXPOSE 8080

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:8080/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start the server (it serves both API and static files)
CMD ["node", "server/index.js"]
