import React, { Component } from "react";
import { connect } from "react-redux";
import { RouteComponentProps } from "react-router";
import { Dispatch } from "redux";
import { fetchAndParseContent, fetchContent, fetchPromoPage } from "../contenful/ContentfulActions";
import { ContentModelName, PromoPage } from "../contenful/types";
import { AppMode } from "../http/protocol";
import { LoginStatus } from "../http/Types";
import { getContainer } from "../ioc/IOCSetup";
import { DynamicContentView } from "../landingpage/pagesection/DynamicContentView";
import Page from "../layout/Page";
import Root from "../layout/Root";
import { AppState } from "../RootReducer";
import "./styles/PromoPageView.scss";
import MetaHelmet from "../utils/MetaHelmet";

interface State {
  promoPage?: PromoPage;
  loading?: boolean;
}

interface PropsFromState {
  lng?: string;
  appMode?: AppMode;
  loggedIn: boolean;
  entries?: Record<string, unknown>[];
}

type AllProps = PropsFromState & OtherProps & PropsFromDispatch;

export class PromoPageView extends Component<AllProps, State> {
  constructor(props: AllProps) {
    super(props);
    this.state = {
      loading: true,
    };
  }
  componentDidMount(): void {
    this.loadContent();
  }

  loadContent() {
    const params = this.props.match.params;
    if (params.id) {
      const lng = getContainer().getSettingsService().getActiveLocale().code;
      fetchPromoPage(params.id, lng ?? "en")
        .then((i: PromoPage[]) => {
          if (i.length == 0) {
            this.props.history.push("/404");
          } else {
            this.setState({ promoPage: i[0], loading: false });
          }
        })
        .catch(() => {
          this.props.history.push("/404");
        });
    }
  }
  componentDidUpdate(prevProps: AllProps, prevState: State): void {
    if ((this.props.lng && this.props.lng != prevProps.lng) || this.props.match.params.id != prevProps.match.params.id) {
      this.loadContent();
    }
    if (this.state.promoPage != prevState.promoPage) {
      if (this.props.location.hash) {
        const yOffset = -70;
        const element = document.querySelector(this.props.location.hash);

        if (element) {
          const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
          window.scrollTo({ top: y, behavior: "auto" });
        }
      } else {
        window.scrollTo({ top: 0 });
      }
    } else if (this.props.location.hash != prevProps.location.hash) {
      if (!this.props.location.hash) {
        window.scrollTo({ top: 0 });
      } else {
        const yOffset = -70;
        const element = document.querySelector(this.props.location.hash);

        if (element) {
          const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
          window.scrollTo({ top: y, behavior: "auto" });
        }
      }
    }
  }

  render() {
    let seoTitle = "";
    let seoDescription = "";
    if (this.state.promoPage?.seo) {
      seoTitle = this.state.promoPage.seo.title || "";
      seoDescription = this.state.promoPage.seo.description || "";
    }
    if (!this.state.promoPage) {
      // Reserve a viewport of in-flow height while the promo CMS content loads so the sibling
      // footer is not painted high and then shoved down when the tall content arrives.
      return <div className="content-height-reserve" />;
    }
    const promoItem = this.state.promoPage;

    return (
      <Root
        key={promoItem.id ?? promoItem.nameId}
        className={`promopage ${promoItem.cssClassName ? promoItem.cssClassName : promoItem.id}`}
      >
        <Page>
          <MetaHelmet
            title={seoTitle}
            description={seoDescription}
            keywords={""}
          />
          <DynamicContentView
            dynamicContent={promoItem.dynamicContent && promoItem.dynamicContent}
            loggedIn={this.props.loggedIn}
          />
        </Page>
      </Root>
    );
  }
}

type OtherProps = RouteComponentProps<{ id?: string }>;

interface PropsFromDispatch {
  fetchContent: typeof fetchContent;
}

const mapStateToProps = (appState: AppState) => {
  return {
    appMode: appState.user.appMode,
    loggedIn: LoginStatus.LOGGED_IN == appState.user.status,
  };
};

const mapDispatchToProps = (dispatch: Dispatch) => {
  return {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    fetchContent: () => dispatch(fetchAndParseContent(ContentModelName.PROMOPAGE, getContainer().getSettingsService().getActiveLocale().code, true) as any),
  };
};

export default connect(mapStateToProps, mapDispatchToProps)(PromoPageView);
