export { ServiceErrorOverlay } from './ServiceErrorOverlay';
export type {
  ServiceErrorOverlayProps,
  ServiceErrorOverlayPlacement
} from './ServiceErrorOverlay';

export {
  ServiceErrorClassifier,
  defaultServiceErrorClassifier,
  extractRawErrorMessage
} from './domain/ServiceErrorClassifier';
export type {
  ErrorClassifier,
  ServiceErrorCategory,
  ServiceErrorDescriptor,
  ServiceErrorSeverity
} from './domain/ServiceErrorDescriptor';

export {
  SERVICE_ERROR_VISUAL_MAP,
  getServiceErrorVisualMeta
} from './config/serviceErrorVisualConfig';
export type { ServiceErrorVisualMeta } from './config/serviceErrorVisualConfig';
