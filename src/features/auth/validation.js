export function validateCredentials(email, password) {
  const errors = {};
  if (!email.trim()) errors.email = "Enter your email.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = "Enter a valid email address.";
  if (!password.trim()) errors.password = "Please enter your password.";
  return errors;
}

export function validateSignup(email, password, confirmation, minimum) {
  const errors = validateCredentials(email, password);
  if (!errors.password && password.length < minimum) errors.password = `Use at least ${minimum} characters.`;
  if (!confirmation) errors.confirmPassword = "Re-enter your password.";
  else if (confirmation !== password) errors.confirmPassword = "Passwords don't match.";
  return errors;
}
