import { ReactNode } from "react";
import { Text } from "../../core/ui/atoms/Text/Text";
import "./FormLabel.scss";

/**
 * Caption for a single onboarding form control.
 *
 * Owning `htmlFor` here and offering no `id` keeps the label from claiming an id
 * its control needs — pointing `for` at the label itself leaves the control
 * unlabelled. Fields whose caption names a group of controls rather than one
 * control cannot use this and wire up `aria-labelledby` at the call-site.
 *
 * `forms-label` carries its own colour rule (FormLabel.scss) and is also a hook
 * operator skins target, so dropping it needs a grep of nano-skins first.
 */
export const FormLabel = ({ htmlFor, children }: { htmlFor: string; children: ReactNode }) => (
  <Text
    as="label"
    size="s"
    className="forms-label"
    htmlFor={htmlFor}
  >
    {children}
  </Text>
);
