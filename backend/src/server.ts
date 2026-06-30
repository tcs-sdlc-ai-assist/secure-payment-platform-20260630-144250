import express, { Application, Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import paymentRoutes from './routes/paymentRoutes';
import { errorHandler } from './middleware/errorHandler';
import { authMiddleware } from './middleware/authMiddleware';
import { securityMiddleware } from './middleware/securityMiddleware';

// Load environment variables from .env file
dotenv.config();

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Create a write stream (in append mode) for logging
const accessLogStream = fs.createWriteStream(
  path.join(logsDir, 'access.log'),
  { flags: 'a' }
);

const app: Application = express();

// Middleware: Security headers
app.use(helmet());

// Middleware: Enable CORS (configure as needed)
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization'],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  })
);

// Middleware: Logging
app.use(morgan('combined', { stream: accessLogStream }));

// Middleware: Parse JSON and urlencoded bodies
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// PCI DSS & Input Validation Middleware
app.use(securityMiddleware);

// Health check endpoint
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

// API Documentation (Swagger UI)
app.use(
  '/api/docs',
  express.static(path.join(__dirname, '../../docs'))
);

// Authenticated routes
app.use('/api/payments', authMiddleware, paymentRoutes);

// Error handling middleware (must be last)
app.use(errorHandler);

// Handle unknown routes
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Not Found' });
});

// Start server
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Secure Payment Platform backend running on port ${PORT}`);
});

export default app;