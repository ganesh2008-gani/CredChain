import { Router } from 'express';
import {
  anchorCertificate,
  approvePendingCertificate,
  createStudent,
  downloadCertificatePdf,
  getCertificateDetails,
  getInstitutionBlockchainStatus,
  getInstitutionOverview,
  getInstitutionProfile,
  getStudentDetails,
  issueCertificate,
  listCertificates,
  listStudents,
  revokeCertificate,
  updateInstitutionProfile,
  updateStudent,
} from '../controllers/institutionController.js';
import {
  authenticate,
  authorizeRoles,
  requireInstitutionScope,
} from '../middleware/authMiddleware.js';

const router = Router();

// Strictly enforce authentication + Institution role + institution scope on all routes
router.use(authenticate, authorizeRoles('institution'), requireInstitutionScope);

router.get('/blockchain-status', getInstitutionBlockchainStatus);
router.get('/overview', getInstitutionOverview);

router.get('/students', listStudents);
router.post('/students', createStudent);
router.get('/students/:id', getStudentDetails);
router.put('/students/:id', updateStudent);

router.get('/certificates', listCertificates);
router.post('/certificates', issueCertificate);
router.get('/certificates/:id', getCertificateDetails);
router.get('/certificates/:id/pdf', downloadCertificatePdf);
router.post('/certificates/:id/anchor', anchorCertificate);
router.patch('/certificates/:id/issue', approvePendingCertificate);
router.patch('/certificates/:id/revoke', revokeCertificate);

router.get('/profile', getInstitutionProfile);
router.put('/profile', updateInstitutionProfile);

export default router;
