import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { errorHandler, notFound } from './middleware/error';
import authRoutes from './modules/auth/auth.routes';
import userRoutes from './modules/users/users.routes';
import propertyRoutes from './modules/properties/properties.routes';
import favoriteRoutes from './modules/favorites/favorites.routes';
import inquiryRoutes from './modules/inquiries/inquiries.routes';
import bookingRoutes from './modules/bookings/bookings.routes';
import leaseRoutes from './modules/leases/leases.routes';
import messageRoutes from './modules/messages/messages.routes';
import adminRoutes from './modules/admin/admin.routes';

export const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.get('/health', (_req, res) => res.json({ ok: true }));

const api = express.Router();
api.use('/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 100, standardHeaders: true, legacyHeaders: false }), authRoutes);
api.use('/users', userRoutes);
api.use('/properties', propertyRoutes);
api.use('/favorites', favoriteRoutes);
api.use('/inquiries', inquiryRoutes);
api.use('/admin', adminRoutes);
api.use('/messages', messageRoutes);
api.use('/leases', leaseRoutes);
api.use('/bookings', bookingRoutes);
app.use('/api/v1', api);

app.use(notFound);
app.use(errorHandler);
