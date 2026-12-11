export function readPositiveInteger(value, fallback, maximum) {
  if (value === undefined) {
    return fallback;
  }

  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
    return null;
  }

  const number = Number(value);

  if (!Number.isSafeInteger(number) || number > maximum) {
    return null;
  }

  return number;
}

export function sendError(res, status, code, message, fields, extra) {
  return res.status(status).json({
    error: { code, message, ...(fields && { fields }), ...extra },
  });
}


export function readPagination(query, defaultLimit) {
  const page = readPositiveInteger(query.page, 1, 1_000_000);
  const limit = readPositiveInteger(query.limit, defaultLimit, 100);

  if (page === null || limit === null) {
    return null;
  }

  return { page, limit, offset: (page - 1) * limit };
}

export function sendInvalidPagination(res) {
  return sendError(
    res,
    400,
    "INVALID_PAGINATION",
    "Page must be a whole number from 1 to 1000000. Limit must be from 1 to 100."
  );
}


const MAX_ID = 2_147_483_647;

export function readId(value) {
  return readPositiveInteger(value, null, MAX_ID);
}