interface AxiosLikeError {
  response?: {
    data?: {
      message?: string | string[];
      error?: string;
    };
  };
  message?: string;
}

export function extractBenefitProcessErrorMessage(
  err: unknown,
  fallback: string,
): string {
  if (!err) return fallback;
  if (typeof err === 'string') return err;
  const typed = err as AxiosLikeError;
  const apiMsg = typed.response?.data?.message;
  if (Array.isArray(apiMsg) && apiMsg.length > 0) {
    return apiMsg.join(' · ');
  }
  if (typeof apiMsg === 'string' && apiMsg.trim().length > 0) {
    return apiMsg.trim();
  }
  if (
    typeof typed.response?.data?.error === 'string' &&
    typed.response.data.error.trim().length > 0
  ) {
    return typed.response.data.error.trim();
  }
  if (typeof typed.message === 'string' && typed.message.trim().length > 0) {
    return typed.message.trim();
  }
  return fallback;
}
