export const sortMaps = {
  users: {
    name: "u.name",
    email: "u.email",
    address: "u.address",
    role: "u.role",
    rating: "rating"
  },
  stores: {
    name: "s.name",
    email: "s.email",
    address: "s.address",
    rating: "rating"
  },
  ratings: {
    name: "u.name",
    email: "u.email",
    score: "r.score"
  }
};

export function buildSort(sortBy, sortDir, map, fallback = "name") {
  const column = map[sortBy] || map[fallback];
  const direction = String(sortDir).toLowerCase() === "desc" ? "DESC" : "ASC";
  return `${column} ${direction}`;
}

export function addFilter(parts, params, column, value) {
  if (value) {
    params.push(`%${value}%`);
    parts.push(`${column} ILIKE $${params.length}`);
  }
}
