import { Router } from 'express';
import {
  downloadStudentCertificatePdf,
  getStudentCertificates,
} from '../controllers/studentController.js';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticate, authorizeRoles('student'));
router.get('/certificates', getStudentCertificates);
router.get('/certificates/:id/pdf', downloadStudentCertificatePdf);

export default router;
