import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import authRoutes from './authRoutes.js';
import adminRoutes from './adminRoutes.js';
import institutionRoutes from './institutionRoutes.js';
import studentRoutes from './studentRoutes.js';
import employerRoutes from './employerRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/institution', institutionRoutes);
router.use('/student', studentRoutes);
router.use('/employer', employerRoutes);

export default router;
