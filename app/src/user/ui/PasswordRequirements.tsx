import { Icon } from "../../core/ui/atoms/Icon/Icon";
import { CompositionRules } from "../../http/protocol";
import { t } from "../../i18n";
import { PASSWORD_COMPOSITION_CHECKS } from "./utils";

interface PasswordRequirementsProps {
  value: string;
  minLength: number;
  composition?: CompositionRules;
}

interface PasswordRuleProps {
  satisfied: boolean;
  label: string;
  testId: string;
}

function PasswordRule({ satisfied, label, testId }: PasswordRuleProps): JSX.Element {
  return (
    <span
      className={`password-rule ${satisfied ? "valid" : "invalid"}`}
      data-testid={testId}
    >
      <Icon
        size={22}
        name="checkbox"
      />
      {label}
    </span>
  );
}

function compositionRuleLabel(rule: keyof CompositionRules): string {
  switch (rule) {
    case "uppercase":
      return t("user.password-requirements-uppercase", undefined, "One uppercase letter");
    case "lowercase":
      return t("user.password-requirements-lowercase", undefined, "One lowercase letter");
    case "number":
      return t("user.password-requirements-number", undefined, "At least 1 number");
    case "special":
      return t("user.password-requirements-special", undefined, "At least 1 special character");
  }
}

/**
 * Live checklist of the password rules the operator's policy requires: the minimum length, plus one
 * row per character class the policy descriptor switches on. Each row ticks once the value satisfies
 * it, using the same character classes the form validates with.
 *
 * @param value - The password as currently typed
 * @param minLength - Minimum length from the policy descriptor
 * @param composition - Required character classes; undefined while the descriptor is loading, in which case only the length row shows
 */
export function PasswordRequirements({ value, minLength, composition }: PasswordRequirementsProps): JSX.Element {
  return (
    <div
      className="password-rules"
      data-testid="password-requirements"
    >
      <PasswordRule
        satisfied={value.length >= minLength}
        label={t("user.password-requirements-minimum", { minLength }, `At least ${minLength} characters`)}
        testId="password-rule-min-length"
      />
      {PASSWORD_COMPOSITION_CHECKS.filter(({ rule }) => composition?.[rule]).map(({ rule, pattern }) => (
        <PasswordRule
          key={rule}
          satisfied={pattern.test(value)}
          label={compositionRuleLabel(rule)}
          testId={`password-rule-${rule}`}
        />
      ))}
    </div>
  );
}
