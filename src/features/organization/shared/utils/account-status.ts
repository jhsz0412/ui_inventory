export type AccountAccessState =
  | "eligible"
  | "employee-inactive"
  | "account-disabled"
  | "both-inactive"
  | "unknown";

export type AccountAccessTone =
  | "success"
  | "warning"
  | "danger"
  | "muted";

export type AccountAccessInfo = {
  state: AccountAccessState;
  label: string;
  description: string;
  tone: AccountAccessTone;
};

/**
 * Login eligibility requires both the user account and the linked employee
 * record to be active. User.IsActive alone is not sufficient.
 */
export function getAccountAccessInfo(
  userIsActive: boolean,
  employeeIsActive: boolean | null | undefined,
): AccountAccessInfo {
  if (employeeIsActive === null || employeeIsActive === undefined) {
    return {
      state: "unknown",
      label: "Unknown",
      description:
        "The linked employee record is unavailable, so sign-in eligibility cannot be determined.",
      tone: "muted",
    };
  }

  if (userIsActive && employeeIsActive) {
    return {
      state: "eligible",
      label: "Eligible",
      description:
        "The employee record and user account are both active. This account can sign in.",
      tone: "success",
    };
  }

  if (userIsActive && !employeeIsActive) {
    return {
      state: "employee-inactive",
      label: "Employee inactive",
      description:
        "The user account is active, but the employee record is inactive. Sign-in is blocked until the employee is reactivated.",
      tone: "warning",
    };
  }

  if (!userIsActive && employeeIsActive) {
    return {
      state: "account-disabled",
      label: "Account disabled",
      description:
        "The employee record is active, but the user account is disabled. Sign-in is blocked until the user account is activated.",
      tone: "warning",
    };
  }

  return {
    state: "both-inactive",
    label: "Both inactive",
    description:
      "The employee record and user account are both inactive. Sign-in is blocked until both are activated.",
    tone: "danger",
  };
}
