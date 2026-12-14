/**
 * Universal Error Helper
 * Guarantees that any error (AxiosError, backend response map, Error object, string)
 * is safely normalized into a clean, human-readable string.
 * Prevents React Native bridge exceptions like:
 * "Value for message cannot be cast from ReadableNativeMap to String"
 */

export function formatErrorMessage(
  error: any,
  fallback = 'An unexpected error occurred. Please try again.'
): string {
  if (!error) return fallback;

  // 1. Direct string
  if (typeof error === 'string') {
    const trimmed = error.trim();
    return trimmed.length > 0 ? trimmed : fallback;
  }

  // 2. Check response data (Axios structure)
  const resData = error.response?.data !== undefined ? error.response.data : error.data;

  if (resData) {
    if (typeof resData === 'string' && resData.trim().length > 0) {
      return resData.trim();
    }

    if (typeof resData === 'object' && resData !== null) {
      // Direct message string
      if (typeof resData.message === 'string' && resData.message.trim().length > 0) {
        return resData.message.trim();
      }

      // Direct detail string
      if (typeof resData.detail === 'string' && resData.detail.trim().length > 0) {
        return resData.detail.trim();
      }

      // Direct error string
      if (typeof resData.error === 'string' && resData.error.trim().length > 0) {
        return resData.error.trim();
      }

      // FastAPI / Pydantic validation list: detail: [{ loc, msg, type }]
      if (Array.isArray(resData.detail) && resData.detail.length > 0) {
        const first = resData.detail[0];
        if (typeof first === 'string' && first.trim().length > 0) return first.trim();
        if (first && typeof first === 'object') {
          const m = first.msg || first.message || first.detail;
          if (typeof m === 'string' && m.trim().length > 0) return m.trim();
        }
      }

      // Array of errors: errors: [...]
      if (Array.isArray(resData.errors) && resData.errors.length > 0) {
        const first = resData.errors[0];
        if (typeof first === 'string' && first.trim().length > 0) return first.trim();
        if (first && typeof first === 'object') {
          const m = first.msg || first.message || first.detail || first.error;
          if (typeof m === 'string' && m.trim().length > 0) return m.trim();
        }
      }

      // Array in message: message: [...]
      if (Array.isArray(resData.message) && resData.message.length > 0) {
        const first = resData.message[0];
        if (typeof first === 'string' && first.trim().length > 0) return first.trim();
        if (first && typeof first === 'object') {
          const m = first.msg || first.message || first.detail || first.error;
          if (typeof m === 'string' && m.trim().length > 0) return m.trim();
        }
      }

      // Nested object: { message: { error: '...' } }
      if (resData.message && typeof resData.message === 'object') {
        const sub = resData.message;
        const subMsg = sub.message || sub.detail || sub.error || sub.msg;
        if (typeof subMsg === 'string' && subMsg.trim().length > 0) {
          return subMsg.trim();
        }
      }

      // Nested error object: { error: { message: '...' } }
      if (resData.error && typeof resData.error === 'object') {
        const sub = resData.error;
        const subMsg = sub.message || sub.detail || sub.error || sub.msg;
        if (typeof subMsg === 'string' && subMsg.trim().length > 0) {
          return subMsg.trim();
        }
      }

      // Django REST non_field_errors
      if (Array.isArray(resData.non_field_errors) && resData.non_field_errors.length > 0) {
        const first = resData.non_field_errors[0];
        if (typeof first === 'string' && first.trim().length > 0) return first.trim();
      }
    }
  }

  // 3. Top-level error.message
  if (typeof error.message === 'string' && error.message.trim().length > 0) {
    return error.message.trim();
  }

  // 4. Nested error.message object
  if (error.message && typeof error.message === 'object') {
    const sub = error.message;
    const subMsg = sub.message || sub.detail || sub.error || sub.msg;
    if (typeof subMsg === 'string' && subMsg.trim().length > 0) {
      return subMsg.trim();
    }
  }

  // 5. error.error
  if (typeof error.error === 'string' && error.error.trim().length > 0) {
    return error.error.trim();
  }

  // 6. error.msg
  if (typeof error.msg === 'string' && error.msg.trim().length > 0) {
    return error.msg.trim();
  }

  return fallback;
}

export default formatErrorMessage;
