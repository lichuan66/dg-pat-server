import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import * as dashboardController from '../controllers/dashboardController';
import authRoutes from './auth';
import userRoutes from './users';
import roomRoutes from './rooms';
import petRoutes from './pets';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/rooms', roomRoutes);
router.use('/pets', petRoutes);
router.get('/dashboard/stats', authMiddleware, dashboardController.stats);

export default router;
