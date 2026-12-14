import { Route, Switch } from "react-router-dom";
import Page from "./layout/Page";
import Root from "./layout/Root";
import MenusLayout from "./ui/navigation/MenuLayout";
import { DefaultPageLoader } from "./DefaultPageLoader";
import Footer from "./footer/Footer";

export const SuspenseLoaders = () => {
  return (
    <Route>
      <MenusLayout>
        <Switch>
          <Route path={"/casino"}>
            <>
              <Root>
                <Page>
                  <div className={"casino-container"}>
                    <div className="preloader">
                      <DefaultPageLoader />
                    </div>
                  </div>
                </Page>
              </Root>
              <Footer />
            </>
          </Route>
          <Route path={"/sportsbook"}>
            <>
              <Root>
                <div className="content-height-reserve">
                  <div className="preloader">
                    <DefaultPageLoader />
                  </div>
                </div>
              </Root>
              <Footer />
            </>
          </Route>
          <Route path={"/poker"}>
            <>
              <Root>
                <div className="content-height-reserve">
                  <div className="preloader">
                    <DefaultPageLoader />
                  </div>
                </div>
              </Root>
              <Footer />
            </>
          </Route>
          <Route>
            <Root>
              <DefaultPageLoader />
            </Root>
          </Route>
        </Switch>
      </MenusLayout>
    </Route>
  );
};
