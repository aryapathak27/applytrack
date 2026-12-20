import { Router } from 'express';
import * as applicationController from '../controllers/application.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  applicationIdParamSchema,
  createApplicationSchema,
  exportApplicationsQuerySchema,
  listApplicationsQuerySchema,
  remindersQuerySchema,
  updateApplicationSchema
} from '../validators/application.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/stats', asyncHandler(applicationController.stats));
router.get(
  '/reminders',
  validate({ query: remindersQuerySchema }),
  asyncHandler(applicationController.reminders)
);
router.get(
  '/export',
  validate({ query: exportApplicationsQuerySchema }),
  asyncHandler(applicationController.exportCsv)
);

router.get(
  '/',
  validate({ query: listApplicationsQuerySchema }),
  asyncHandler(applicationController.list)
);

router.post(
  '/',
  validate({ body: createApplicationSchema }),
  asyncHandler(applicationController.create)
);

router.get(
  '/:id',
  validate({ params: applicationIdParamSchema }),
  asyncHandler(applicationController.getById)
);

router.patch(
  '/:id',
  validate({ params: applicationIdParamSchema, body: updateApplicationSchema }),
  asyncHandler(applicationController.update)
);

router.delete(
  '/:id',
  validate({ params: applicationIdParamSchema }),
  asyncHandler(applicationController.remove)
);

export default router;
