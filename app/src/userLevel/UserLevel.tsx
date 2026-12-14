import { BLOCKS } from "@contentful/rich-text-types";
import React from "react";
import { ProgressBar } from "react-bootstrap";
import { connect } from "react-redux";
import { Redirect, RouteComponentProps } from "react-router";
import { Dispatch } from "redux";
import { fetchUserLevelsPage } from "../contenful/ContentfulActions";
import ContentfulClientService from "../contenful/ContentfulClientService";
import { renderContentAsComponent } from "../contentutils";
import { Settings, UserLevelView } from "../http/protocol";
import { t } from "../i18n";
import { getContainer } from "../ioc/IOCSetup";
import { AppState } from "../RootReducer";
import { fetchSettings } from "../settings/SettingsActions";
import { AccountCard } from "../ui/AccountUI";
import { UserLevelIcon } from "./UserLevelIcon";
import { fetchUserLevelView } from "../user/UserActions";
import { ImageObject } from "../contenful/types";
import "./UserLevel.scss";

// TypeScript interfaces for proper typing
interface ContentfulFile {
  url: string;
  contentType: string;
}

interface ContentfulAssetFields {
  title?: string;
  description?: string;
  file: ContentfulFile;
}

interface ContentfulAssetNode {
  data: {
    target: {
      fields: ContentfulAssetFields;
    };
  };
}

interface UserLevelEntry {
  information: string | unknown; // RichTextContent from Contentful
  icons?: ImageObject[];
}

export const richTextOptions = {
  renderNode: {
    [BLOCKS.EMBEDDED_ASSET]: (node: ContentfulAssetNode) => {
      const { title, description, file } = node.data.target.fields;
      const mimeType = file.contentType;
      const mimeGroup = mimeType.split("/")[0];

      if (mimeGroup == "image") {
        return (
          <img
            title={title || undefined}
            alt={description || "info"}
            src={file.url}
          />
        );
      } else {
        return <span style={{ backgroundColor: "red", color: "white" }}> {mimeType} embedded asset </span>;
      }
    },
  },
};

export class UserLevel extends React.Component<AllProps, { entries?: UserLevelEntry[]; loading: boolean; levelsInfoMessege: boolean }> {
  service: ContentfulClientService;
  constructor(props: AllProps) {
    super(props);
    this.state = { loading: true, levelsInfoMessege: false };
    this.service = getContainer().getContentfulClientService();
  }

  componentDidMount(): void {
    window.scroll(0, 0);
    this.props.fetchUserLevelView && this.props.fetchUserLevelView();
    this.loadContent();

    if (this.props.settings == undefined) {
      if (this.props.fetchSettings) {
        this.props.fetchSettings();
      }
    }
  }

  componentDidUpdate(prevProps: AllProps): void {
    if (this.props.lng && this.props.lng != prevProps.lng) {
      this.loadContent();
    }
  }

  loadContent() {
    fetchUserLevelsPage(this.props.lng).then((i) => {
      this.setState({ entries: i, loading: false });
      if (i.length == 0) {
        this.setState({ levelsInfoMessege: true });
      }
    });
  }
  renderInformation() {
    const data = this.state.entries && this.state.entries.length > 0 && this.state.entries[0];
    return (
      <div className="info-container">
        <h1 className="title">{t("userLevel.benefits")}</h1>
        {data && typeof data === "object" && data.information && renderContentAsComponent(data.information as unknown as string, richTextOptions)}
      </div>
    );
  }
  render() {
    const settings = this.props.settings;
    const showUserLevel = settings && settings.showUserLevel;

    if (!this.props.loggedIn) {
      return <Redirect to={"/"} />;
    }
    if (!showUserLevel) {
      return <Redirect to={"/"} />;
    }

    const userLevel = this.props.userLevelView;
    const currentLevel: number | undefined = userLevel && userLevel.currentLevel;
    const nextLevel = userLevel && userLevel.nextLevelName;
    const nextLevelPercentage: number | undefined = userLevel && userLevel.nextLevelProgressionPercentage;

    if (this.state.loading) {
      return (
        <div className={"content-padding"}>
          <div
            id="jsLoader"
            className="js-loader"
          >
            <div className="lds-facebook">
              <div />
              <div />
              <div />
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className={"content-padding"}>
        <h4 className={"section"}>{t("userLevel.vipLevel")}</h4>
        <AccountCard className={`user-level`}>
          <div className="progress-container">
            <div className="level-title">
              <UserLevelIcon
                currentLevel={currentLevel ?? 0}
                wrapperClassName="level-icon"
              />
              {t(`userLevel.name.${userLevel && userLevel.currentLevelName}`)}
            </div>
            <div className={"vip-level-progress"}>
              <div className="next-level">
                <span className="title">{nextLevel ? t(`userLevel.nextLevelTitle`) : t(`userLevel.maxLevel`)}</span>
              </div>
              <ProgressBar
                animated
                now={nextLevelPercentage}
              />
              {nextLevel && (
                <>
                  <UserLevelIcon
                    currentLevel={currentLevel !== undefined ? currentLevel + 1 : 0}
                    wrapperClassName="level-next-icon"
                  />
                  <div className="level-next-name name">
                    <span>{t(`userLevel.name.${nextLevel}`)}</span>
                  </div>
                </>
              )}
            </div>
          </div>
          {this.renderInformation()}
          {this.state.levelsInfoMessege && <div>{t("userLevel.no-level-info")}</div>}
        </AccountCard>
      </div>
    );
  }
}

type AllProps = Props & PropsFromState;

interface Props extends RouteComponentProps<{ section?: string; page?: string }> {
  loggedIn?: boolean;
  settings?: Settings;
  userLevelView?: UserLevelView;
  fetchSettings: typeof fetchSettings;
  fetchUserLevelView?: typeof fetchUserLevelView;
}

interface PropsFromState {
  lng: string;
}

const mapStateToProps = ({ settings, user }: AppState) => {
  return {
    settings: settings.settings,
    loggedIn: user.user && user.user.loggedIn,
    userLevelView: user && user.userLevelView,
    lng: getContainer().getSettingsService().getActiveLocale().code,
  };
};

const dispatchToProps = (dispatch: Dispatch) => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fetchUserLevelView: () => dispatch(fetchUserLevelView() as any),
});

export default connect(mapStateToProps, dispatchToProps)(UserLevel);
