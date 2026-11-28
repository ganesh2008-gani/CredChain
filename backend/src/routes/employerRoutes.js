import { Router } from 'express';
import {
  getCandidateProfile,
  getEmployerOverview,
  getEmployerProfile,
  getVerificationHistory,
  requestCandidateConsent,
  searchCandidates,
  updateEmployerProfile,
  verifyCertificate,
} from '../controllers/employerController.js';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.js';

const router = Router();

// Strictly enforce Employer role on all employer verification endpoints
router.use(authenticate, authorizeRoles('employer'));

router.get('/overview', getEmployerOverview);
router.get('/candidates', searchCandidates);
router.get('/candidates/:id', getCandidateProfile);
router.post('/candidates/:id/consent-request', requestCandidateConsent);
router.post('/verify', verifyCertificate);
router.get('/history', getVerificationHistory);
router.get('/profile', getEmployerProfile);
router.put('/profile', updateEmployerProfile);

export default router;
