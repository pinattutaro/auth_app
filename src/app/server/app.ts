import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from './modules/auth/auth.routes';
import timeRoutes from './modules/time/time.router';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';

const api = express();

api.use(cors({ origin: true, credentials: true }));
api.use(cookieParser());
api.use(express.json());

api.use('/auth', authRoutes);
api.use('/time', timeRoutes);

api.use(notFoundHandler);
api.use(errorHandler);

export default api;