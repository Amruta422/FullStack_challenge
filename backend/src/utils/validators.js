const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordPattern = /^(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,16}$/;

export const roles = ["ADMIN", "USER", "OWNER"];

export function validateUserPayload(payload, { requirePassword = true, allowRole = false } = {}) {
  const errors = {};
  validateName(payload.name, errors);
  validateEmail(payload.email, errors);
  validateAddress(payload.address, errors);

  if (requirePassword || payload.password) {
    validatePassword(payload.password, errors);
  }

  if (allowRole && !roles.includes(payload.role)) {
    errors.role = "Role must be ADMIN, USER, or OWNER.";
  }

  return errors;
}

export function validateStorePayload(payload) {
  const errors = {};
  validateName(payload.name, errors);
  validateEmail(payload.email, errors);
  validateAddress(payload.address, errors);
  return errors;
}

export function validatePassword(password, errors = {}) {
  if (!passwordPattern.test(password || "")) {
    errors.password = "Password must be 8-16 characters with at least one uppercase letter and one special character.";
  }
  return errors;
}

export function validateRating(score) {
  const value = Number(score);
  if (!Number.isInteger(value) || value < 1 || value > 5) {
    return { score: "Rating must be an integer between 1 and 5." };
  }
  return {};
}

function validateName(name, errors) {
  const length = (name || "").trim().length;
  if (length < 20 || length > 60) {
    errors.name = "Name must be between 20 and 60 characters.";
  }
}

function validateEmail(email, errors) {
  if (!emailPattern.test(email || "")) {
    errors.email = "Email must be valid.";
  }
}

function validateAddress(address, errors) {
  if (!address || address.length > 400) {
    errors.address = "Address is required and must be at most 400 characters.";
  }
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}
