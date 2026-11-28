import { Router } from 'express';
import {
  authorizeInstitution,
  emergencyRevokeCertificate,
  getAdminOverview,
  revokeInstitutionAuthorization,
} from '../controllers/adminController.js';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticate, authorizeRoles('admin'));

router.get('/overview', getAdminOverview);
router.post('/institutions/authorize', authorizeInstitution);
router.post('/institutions/revoke', revokeInstitutionAuthorization);
router.post('/certificates/emergency-revoke', emergencyRevokeCertificate);

export default router;
