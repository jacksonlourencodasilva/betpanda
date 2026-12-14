import Button from "../core/ui/atoms/Button/Button";
import { Icon, IconName } from "../core/ui/atoms/Icon/Icon";
import { IdpLoginParameters, LoginType } from "../http/protocol";
import "./sso.scss";
import { NavigateToSsoCallback } from "./SsoList";

interface SsoListItemProps {
  item: IdpLoginParameters;
  navigateToSso: NavigateToSsoCallback;
}

const ICON_NAME_BY_LOGIN_TYPE: Partial<Record<LoginType, IconName>> = {
  [LoginType.GOOGLE]: "google",
  [LoginType.DISCORD]: "discord",
  [LoginType.TELEGRAM]: "telegram",
};

// Provider names are brand proper nouns, so they are not translated.
function toBrandLabel(loginType: LoginType): string {
  return loginType.charAt(0).toUpperCase() + loginType.slice(1).toLowerCase();
}

function SsoListItem({ item, navigateToSso }: SsoListItemProps) {
  const iconName = (item.loginType && ICON_NAME_BY_LOGIN_TYPE[item.loginType]) || "questionMark";
  const displayName = item.loginType ? toBrandLabel(item.loginType) : "";

  return (
    <li>
      <Button
        data-testid={`sso-login-button-${item.loginType}`}
        variant="secondary"
        size="small"
        onClick={(event) => {
          if (item.loginType) {
            navigateToSso(event, item.loginType, item.loginData?.["path"]);
          }
        }}
      >
        <Icon
          name={iconName}
          size={16}
          data-testid={`sso-login-icon-${item.loginType}`}
        />
        {displayName}
      </Button>
    </li>
  );
}

export default SsoListItem;
