interface AxiosLikeErrorShape {
  response?: {
    data?: {
      message?: string | string[];
      error?: string;
    };
  };
  message?: string;
}

export function extractSuspensionProcessErrorMessage(
  err: unknown,
  fallback: string,
): string {
  if (typeof err === 'string' && err.trim()) return err;
  if (typeof err === 'object' && err !== null) {
    const shaped = err as AxiosLikeErrorShape;
    const rawMsg = shaped.response?.data?.message;
    if (Array.isArray(rawMsg) && rawMsg.length > 0) {
      return rawMsg.join(' · ');
    }
    if (typeof rawMsg === 'string' && rawMsg.trim()) {
      return rawMsg;
    }
    if (
      typeof shaped.response?.data?.error === 'string' &&
      shaped.response.data.error.trim()
    ) {
      return shaped.response.data.error;
    }
    if (typeof shaped.message === 'string' && shaped.message.trim()) {
      return shaped.message;
    }
  }
  return fallback;
}
