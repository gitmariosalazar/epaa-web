interface StructuredApiError {
  message?: string | string[];
  status?: number;
  data?: {
    message?: string | string[];
    error?: string;
  };
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Extrae un mensaje legible y seguro desde cualquier error HTTP/Axios/Error
 * sin recurrir a `any`.
 */
export function extractOwnerProcessErrorMessage(
  error: unknown,
  fallback = 'Ocurrió un error inesperado al procesar la operación.',
): string {
  if (typeof error === 'string' && error.trim()) {
    return error.trim();
  }

  if (isObjectRecord(error)) {
    const structured = error as StructuredApiError;
    const nestedMessage = structured.data?.message;
    if (Array.isArray(nestedMessage) && nestedMessage.length > 0) {
      return nestedMessage.join('. ');
    }
    if (typeof nestedMessage === 'string' && nestedMessage.trim()) {
      return nestedMessage.trim();
    }

    const directMessage = structured.message;
    if (Array.isArray(directMessage) && directMessage.length > 0) {
      return directMessage.join('. ');
    }
    if (typeof directMessage === 'string' && directMessage.trim()) {
      return directMessage.trim();
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message.trim();
  }

  return fallback;
}

export function isOwnerProcessNotFoundError(error: unknown): boolean {
  if (isObjectRecord(error) && (error as StructuredApiError).status === 404) {
    return true;
  }
  const msg = extractOwnerProcessErrorMessage(error, '').toLowerCase();
  return (
    msg.includes('no encontrad') ||
    msg.includes('not found') ||
    msg.includes('404')
  );
}
