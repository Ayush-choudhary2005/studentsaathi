const ERROR_CODE_MESSAGES: Record<string, string> = {
  TEST_LOCKED:
    "This test is locked because it is already published or has student attempts.",
  TEST_INCOMPLETE:
    "Add at least one question with an answer key before publishing this test.",
  TEST_NOT_AVAILABLE:
    "This test is not available right now. Please refresh and try again.",
  INVALID_ANSWERS:
    "Your answers could not be saved because the format was invalid.",
  ATTEMPT_NOT_FOUND:
    "Test attempt was not found. Please return to Tests and try again.",
  QUESTION_NOT_FOUND:
    "Question was not found in this test.",
  ADMIN_ONLY:
    "You do not have permission to perform this action.",
  NOT_SIGNED_IN:
    "Please log in to continue.",
};

/**
 * Extracts a friendly user-facing error message from a Supabase / database error.
 * Never returns raw SQL or internal database error details.
 */
export function friendlyErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  const message =
    typeof error === "string"
      ? error
      : error && typeof error === "object" && "message" in error
        ? String((error as { message: unknown }).message)
        : "";

  for (const [code, friendly] of Object.entries(ERROR_CODE_MESSAGES)) {
    if (message.includes(code)) {
      return friendly;
    }
  }

  const lower = message.toLowerCase();
  if (
    lower.includes("already been registered") ||
    lower.includes("already exists") ||
    lower.includes("duplicate key")
  ) {
    return "This username is already taken. Please choose another.";
  }

  if (lower.includes("invalid login credentials")) {
    return "Incorrect username or password.";
  }

  if (lower.includes("rate limit")) {
    return "Too many attempts. Please wait a moment and try again.";
  }

  return fallback;
}
