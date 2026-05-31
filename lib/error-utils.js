function makeError(code, message, details, suggestion) {
  return {
    code,
    message,
    details: details || {},
    suggestion: suggestion || 'Check the input and retry.'
  };
}

class XmindToolError extends Error {
  constructor(code, message, details, suggestion) {
    super(message);
    this.name = 'XmindToolError';
    this.code = code;
    this.details = details || {};
    this.suggestion = suggestion || 'Check the input and retry.';
  }

  toJSON() {
    return makeError(this.code, this.message, this.details, this.suggestion);
  }
}

function toToolError(error) {
  if (error instanceof XmindToolError) return error.toJSON();
  return makeError(
    'INTERNAL_ERROR',
    error && error.message ? error.message : 'Unexpected failure',
    {},
    'If this repeats, run xmind_inspect on the file and include the result.'
  );
}

function ok(data) {
  return {
    content: [{
      type: 'text',
      text: JSON.stringify(data, null, 2)
    }],
    structuredContent: data
  };
}

function fail(error) {
  const payload = {
    success: false,
    error: toToolError(error)
  };
  return ok(payload);
}

function wrapTool(handler) {
  return async (input) => {
    try {
      return ok(await handler(input));
    } catch (error) {
      return fail(error);
    }
  };
}

module.exports = { XmindToolError, makeError, toToolError, ok, fail, wrapTool };
