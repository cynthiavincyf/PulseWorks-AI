// Small helpers shared by the list endpoints (users, teams, projects, tasks)

// Escapes characters that have a special meaning in a regular expression,
// so a search for "a.b" looks for the text "a.b" and nothing else.
export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Query-string values must be plain text. This blocks operator injection like ?role[$ne]=x
export const allPlainText = (values) =>
  Object.values(values).every((v) => v === undefined || typeof v === "string");

// Reads ?page=2&limit=10. Returns { page, limit, skip } or { error }.
export const parsePagination = (query, { defaultLimit = 10, maxLimit = 50 } = {}) => {
  const { page: rawPage, limit: rawLimit } = query;
  if (!allPlainText({ page: rawPage, limit: rawLimit }))
    return { error: "Invalid page or limit" };

  const page = rawPage === undefined ? 1 : Number(rawPage);
  const limit = rawLimit === undefined ? defaultLimit : Number(rawLimit);

  if (!Number.isInteger(page) || page < 1)
    return { error: "Page must be a whole number of 1 or more" };
  if (!Number.isInteger(limit) || limit < 1 || limit > maxLimit)
    return { error: `Limit must be a whole number from 1 to ${maxLimit}` };

  return { page, limit, skip: (page - 1) * limit };
};

// The paging details sent back with a list
export const pageInfo = (total, page, limit) => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});