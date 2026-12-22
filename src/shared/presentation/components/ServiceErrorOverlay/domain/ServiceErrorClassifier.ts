import type {
  ErrorClassifier,
  ServiceErrorCategory,
  ServiceErrorDescriptor,
  ServiceErrorSeverity
} from './ServiceErrorDescriptor';

interface ErrorClassificationRule {
  readonly category: ServiceErrorCategory;
  readonly severity: ServiceErrorSeverity;
  readonly badgeLabel: string;
  readonly title: string;
  readonly description: string;
  readonly hint: string;
  readonly retryable: boolean;
  readonly matches: (normalizedMessage: string, statusCode: number | null) => boolean;
}

/**
 * Declarative error classification registry (OCP).
 * Add new error patterns here without modifying classifier orchestration or UI.
 */
const DEFAULT_ERROR_CLASSIFICATION_RULES: readonly ErrorClassificationRule[] = [
  {
    category: 'network',
    severity: 'error',
    badgeLabel: 'Sin conexión',
    title: 'No se pudo conectar con el servidor',
    description:
      'No fue posible establecer comunicación con el servicio para cargar los datos en este momento.',
    hint: 'Verifica tu conexión a internet o que el servicio se encuentre disponible e intenta nuevamente.',
    retryable: true,
    matches: (msg, status) =>
      status === 0 ||
      msg.includes('network error') ||
      msg.includes('err_network') ||
      msg.includes('failed to fetch') ||
      msg.includes('load failed') ||
      msg.includes('networkerror') ||
      msg.includes('net::err_') ||
      msg.includes('econnrefused')
  },
  {
    category: 'timeout',
    severity: 'warning',
    badgeLabel: 'Tiempo agotado',
    title: 'La solicitud tardó demasiado en responder',
    description:
      'El servidor excedió el tiempo máximo de espera al consultar la información solicitada.',
    hint: 'El servicio puede estar procesando una carga alta. Reintenta en unos segundos.',
    retryable: true,
    matches: (msg, status) =>
      status === 408 ||
      status === 504 ||
      msg.includes('timeout') ||
      msg.includes('econnaborted') ||
      msg.includes('timed out')
  },
  {
    category: 'auth',
    severity: 'warning',
    badgeLabel: 'Acceso restringido',
    title: 'Sesión expirada o sin permisos',
    description:
      'Tu sesión actual no tiene autorización para consultar este recurso o necesita renovarse.',
    hint: 'Recarga la sesión o consulta con el administrador si el problema persiste.',
    retryable: false,
    matches: (msg, status) =>
      status === 401 ||
      status === 403 ||
      msg.includes('unauthorized') ||
      msg.includes('forbidden') ||
      msg.includes('no autorizado') ||
      msg.includes('sesión expirada')
  },
  {
    category: 'server',
    severity: 'error',
    badgeLabel: 'Servicio no disponible',
    title: 'El servicio presentó un inconveniente temporal',
    description:
      'Ocurrió un error interno al procesar la consulta en el servidor de datos.',
    hint: 'Puedes reintentar en unos instantes. Si persiste, comparte el detalle técnico con soporte.',
    retryable: true,
    matches: (msg, status) =>
      (status !== null && status >= 500) ||
      msg.includes('internal server error') ||
      msg.includes('bad gateway') ||
      msg.includes('service unavailable') ||
      msg.includes('status code 5')
  }
];

const FALLBACK_DESCRIPTOR: Omit<ServiceErrorDescriptor, 'technicalDetail'> = {
  category: 'unknown',
  severity: 'error',
  badgeLabel: 'Error de carga',
  title: 'No se pudo cargar la información',
  description:
    'Se produjo un problema inesperado al obtener los datos de esta vista.',
  hint: 'Intenta actualizar nuevamente o revisa el detalle técnico si el error continúa.',
  retryable: true
};

function extractStatusCode(rawError: unknown): number | null {
  if (!rawError || typeof rawError !== 'object') return null;
  const candidate = rawError as {
    status?: unknown;
    statusCode?: unknown;
    response?: { status?: unknown };
  };
  const status =
    candidate.response?.status ?? candidate.status ?? candidate.statusCode;
  return typeof status === 'number' && Number.isFinite(status) ? status : null;
}

export function extractRawErrorMessage(rawError: unknown): string {
  if (typeof rawError === 'string') {
    return rawError.trim();
  }
  if (rawError instanceof Error) {
    return rawError.message.trim();
  }
  if (rawError && typeof rawError === 'object') {
    const record = rawError as {
      message?: unknown;
      response?: { data?: { message?: unknown } };
    };
    const nested = record.response?.data?.message;
    if (typeof nested === 'string' && nested.trim()) {
      return nested.trim();
    }
    if (Array.isArray(nested) && nested.length > 0) {
      return nested.map(String).join(', ').trim();
    }
    if (typeof record.message === 'string' && record.message.trim()) {
      return record.message.trim();
    }
  }
  return '';
}

/**
 * Pure domain service that classifies raw runtime/HTTP errors into
 * user-friendly `ServiceErrorDescriptor` objects.
 */
export class ServiceErrorClassifier implements ErrorClassifier {
  private readonly rules: readonly ErrorClassificationRule[];

  constructor(
    rules: readonly ErrorClassificationRule[] = DEFAULT_ERROR_CLASSIFICATION_RULES
  ) {
    this.rules = rules;
  }

  classify(rawError: unknown): ServiceErrorDescriptor {
    const rawMessage = extractRawErrorMessage(rawError);
    const normalized = rawMessage.toLowerCase();
    const statusCode = extractStatusCode(rawError);

    const matchedRule = this.rules.find((rule) =>
      rule.matches(normalized, statusCode)
    );

    if (matchedRule) {
      return {
        category: matchedRule.category,
        severity: matchedRule.severity,
        badgeLabel: matchedRule.badgeLabel,
        title: matchedRule.title,
        description: matchedRule.description,
        hint: matchedRule.hint,
        technicalDetail: rawMessage || (statusCode ? `HTTP ${statusCode}` : null),
        retryable: matchedRule.retryable
      };
    }

    return {
      ...FALLBACK_DESCRIPTOR,
      technicalDetail: rawMessage || (statusCode ? `HTTP ${statusCode}` : null)
    };
  }
}

export const defaultServiceErrorClassifier: ErrorClassifier =
  new ServiceErrorClassifier();
