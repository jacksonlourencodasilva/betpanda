import { BrandA } from "../ui/buttons/buttons";
import "./BrandStyles.scss";
import { Route } from "react-router";
import { Link, Switch } from "react-router-dom";
import { Checkbox } from "../ui/notifications/NotificationsComponent";
import { SelectInput } from "../user/ui/form";
import "../ui/AccountPages.scss";
import { AccountCard, AccountPageComponent, Content, ContentTabLink, ContentTabs, Menu, MenuItem } from "../ui/AccountUI";
import React from "react";

export const BrandStyles = () => (
  <>
    <div className={"navbar navbar-expand-lg navbar-light brand-styles-nav"}>
      <ul className="navbar-nav mr-auto">
        <li className={"nav-item"}>
          <Link
            className="nav-link"
            to={"/brand-styles"}
          >
            Buttons
          </Link>
        </li>
        <li className={"nav-item"}>
          <Link
            className="nav-link"
            to={"/brand-styles/forms"}
          >
            Forms
          </Link>
        </li>
        <li className={"nav-item"}>
          <Link
            className="nav-link"
            to={"/brand-styles/account/components"}
          >
            Account
          </Link>
        </li>
      </ul>
    </div>
    <Switch>
      <Route
        exact
        path={"/brand-styles"}
      >
        <Buttons />
      </Route>
      <Route path={"/brand-styles/forms"}>
        <Forms />
      </Route>
      <Route path={"/brand-styles/account"}>
        <Account />
      </Route>
    </Switch>
  </>
);

const Account = () => (
  <AccountPageComponent>
    <Menu>
      <MenuItem to={"/brand-styles/account/components"}>
        <i className={"material-icons"}>account_circle</i>Components
      </MenuItem>
      <MenuItem to={"/brand-styles/account/messages"}>
        <i className={"material-icons"}>mail</i>Messages
      </MenuItem>
    </Menu>
    <Content>
      <Route path={"/brand-styles/account/components"}>
        <ContentTabs>
          <ContentTabLink
            to={"/brand-styles/account/components"}
            exact
          >
            Form Components
          </ContentTabLink>
          <ContentTabLink
            to={"/brand-styles/account/components/cards"}
            exact
          >
            Cards
          </ContentTabLink>
        </ContentTabs>
        <div className={"content-padding"}>
          <Route
            path={"/brand-styles/account/components"}
            exact
          >
            <AccountFormComponents />
          </Route>
          <Route
            path={"/brand-styles/account/components/cards"}
            exact
          >
            <AccountCards />
          </Route>
        </div>
      </Route>
    </Content>
  </AccountPageComponent>
);
const AccountCards = () => (
  <>
    <AccountCard>
      <AccountCardExample />
    </AccountCard>
    <AccountCard>
      <AccountCardExample />
    </AccountCard>
  </>
);
const AccountCardExample = () => (
  <div className={"row"}>
    <div className={"col-md-2 image"}>
      <img src='data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><rect id="Rectangle_1105" data-name="Rectangle 1105" width="80" height="80" rx="5"/></svg>' />
    </div>
    <div className={"col-md-7 content"}>
      <h4>Reload Bonus</h4>
      <div className={"text"}>Get 50% deposit bonus on your next deposit</div>
      <div className={"expires"}>
        <i className={"material-icons"}>query_builder</i> Expires: April 9, 2021 3:05 PM
      </div>
      <div className={"bonus-details"}>
        <a href={"#"}>Bonus Details</a> <i className={"custom-icons custom-icons-cherry"}></i> <i className={"custom-icons custom-icons-spade"}></i>{" "}
        <i className={"material-icons"}>sports_baseball</i>
      </div>
    </div>
    <div className={"col-md-3 actions"}>
      <BrandA className={"btn btn-cta small"}>Deposit</BrandA>
    </div>
  </div>
);
const AccountFormComponents = () => (
  <>
    <h3 className={"section"}>
      <i className={"material-icons"}>account_circle</i>Account
    </h3>
    <div className={"row account-page-row"}>
      <div className={"col-md-6"}>
        <label>Screenname:</label>
        <span className={"help"}>Displayed to other players when playing poker.</span>
      </div>
      <div className={"col-md-6"}>
        <input
          className={"form-control"}
          placeholder={"No name set"}
        />
      </div>
    </div>
    <div className={"row account-page-row"}>
      <div className={"col-md-6"}>
        <label>User ID:</label>
        <span className={"help"}>Displayed to other players when playing poker.</span>
      </div>
      <div className={"col-md-6"}>
        <span className={"form-value"}>A User ID</span>
      </div>
    </div>
    <h3 className={"section"}>
      <i className={"material-icons"}>lock</i>Security
    </h3>
    <div className={"row account-page-row"}>
      <div className={"col-md-6"}>
        <label>Receive notifications</label>
        <span className={"help"}>
          Notifications for this page has been turned of in chrome. Please enable and reload the page if you want to receive notifications.
        </span>
      </div>
      <div className={"col-md-6 align-right"}>
        <Checkbox checked={true} />
      </div>
    </div>
    <div className={"row account-page-row"}>
      <div className={"col-md-6"}>
        <label>Default Currency</label>
        <span className={"help"}>Your default currency when logging in.</span>
      </div>
      <div className={"col-md-6 align-right"}>
        <SelectInput className={"form-control"}>
          <option>BTC</option>
        </SelectInput>
      </div>
    </div>
  </>
);
const FormGroup = (props: { label: string; state: string; value: string; icon?: string }) => (
  <div className={"form-group " + (props.state == "error" ? "has-error" : "")}>
    <label>{props.label}</label>
    <div className={"form-icon-wrapper"}>
      <span className={"form-control-feedback"}>
        <i className={"material-icons"}>{props.icon ? props.icon : "close"}</i>
      </span>
      <input
        className={"form-control " + props.state}
        placeholder={"Placeholder"}
        type={"text"}
        value={props.value}
      />
    </div>
    {props.state == "error" && <span className={"feedback"}>Feedback text goes here</span>}
  </div>
);
const Forms = () => (
  <div
    className={"container brand-styles"}
    style={{ maxWidth: "1200px" }}
  >
    <div className={"row"}>
      <div className={"col-12"}>
        <h1>Input</h1>
        <div className={"row buttons"}>
          <div className={"col-4"}>
            <div className={"button-group"}>
              <form>
                <FormGroup
                  label={"Default with Placeholder"}
                  state={""}
                  value={""}
                  icon={"person"}
                />
                <FormGroup
                  label={"Default"}
                  state={""}
                  value={"Default State"}
                  icon={"search"}
                />
                <FormGroup
                  label={"Focus"}
                  state={"focus"}
                  value={"Focused State"}
                  icon={"ss"}
                />
                <FormGroup
                  label={"Error"}
                  state={"error"}
                  value={"Error State"}
                />
                <div className={"form-group"}>
                  <label>Select Input</label>
                  <SelectInput className={"form-control"}>
                    <option>A Value</option>
                    <option>B Value</option>
                  </SelectInput>
                </div>
                <div className={"form-group"}>
                  <label>Checkbox Switch Style</label>
                  <br />
                  <Checkbox />
                </div>
                <div className={"form-group"}>
                  <label>Checkbox Switch Style (Checked)</label>
                  <br />
                  <Checkbox checked={true} />
                </div>
              </form>
            </div>
          </div>
        </div>
        <div className={"row buttons panel-buttons"}>
          <div className={"col-4"}>
            <div className={"button-group button-wrapper"}>
              <form className={"popup"}>
                <FormGroup
                  label={"Default with Placeholder"}
                  state={""}
                  value={""}
                />
                <FormGroup
                  label={"Default"}
                  state={""}
                  value={"Default State"}
                />
                <FormGroup
                  label={"Focus"}
                  state={"focus"}
                  value={"Focused State"}
                />
                <FormGroup
                  label={"Error"}
                  state={"error"}
                  value={"Error State"}
                />
                <div className={"form-group"}>
                  <label>Select Input</label>
                  <SelectInput className={"form-control"}>
                    <option>A Value</option>
                    <option>B Value</option>
                  </SelectInput>
                </div>
                <div className={"form-group"}>
                  <label>Checkbox Switch Style</label>
                  <br />
                  <Checkbox />
                </div>
                <div className={"form-group"}>
                  <label>Checkbox Switch Style (Checked)</label>
                  <br />
                  <Checkbox checked={true} />
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);
const Buttons = () => (
  <div
    className={"container brand-styles"}
    style={{ maxWidth: "1200px" }}
  >
    <div className={"row"}>
      <div className={"col-12"}>
        <h1>Standard Buttons</h1>
        <div className={"row buttons"}>
          <div className={"col-12"}>
            <ButtonStyles
              btn={"cta"}
              label={"CTA"}
            />
          </div>
        </div>
        <div className={"row buttons"}>
          <div className={"col-12"}>
            <ButtonStyles
              btn={"primary"}
              label={"Primary"}
            />
          </div>
        </div>
        <div className={"row buttons"}>
          <div className={"col-12"}>
            <ButtonStyles
              btn={"secondary"}
              label={"Secondary"}
            />
          </div>
        </div>
        <div className={"row buttons panel-buttons"}>
          <div className={"col-12"}>
            <ButtonStyles
              btn={"secondary-popup"}
              label={"Secondary Popup"}
            />
          </div>
        </div>

        <h1>Small Buttons</h1>
        <div className={"row buttons"}>
          <div className={"col-12"}>
            <ButtonStyles
              btn={"cta"}
              label={"CTA"}
              size={"small"}
            />
          </div>
        </div>
        <div className={"row buttons"}>
          <div className={"col-12"}>
            <ButtonStyles
              btn={"primary"}
              size={"small"}
              label={"Primary"}
            />
          </div>
        </div>
        <div className={"row buttons"}>
          <div className={"col-12"}>
            <ButtonStyles
              btn={"secondary"}
              size={"small"}
              label={"Secondary"}
            />
          </div>
        </div>

        <h1>Full Width Buttons</h1>
        <div className={"row buttons"}>
          <div className={"col-md-4"}>
            <ButtonStyles
              btn={"cta"}
              label={"CTA Default"}
              size={"full-width "}
              displayOne={true}
            />
          </div>
        </div>
        <div className={"row buttons"}>
          <div className={"col-md-4"}>
            <ButtonStyles
              btn={"cta"}
              size={"full-width large"}
              label={"CTA Large"}
              displayOne={true}
            />
          </div>
        </div>
        <div className={"row buttons"}>
          <div className={"col-md-4"}>
            <ButtonStyles
              btn={"cta"}
              size={"full-width small"}
              label={"CTA Small"}
              displayOne={true}
            />
          </div>
        </div>
      </div>
    </div>
  </div>
);
const ButtonStyles = (props: { btn: string; label: string; size?: string; displayOne?: boolean }) => (
  <div className={"button-group"}>
    <h2>
      {props.label}
      <span className={"badge badge-primary"}>
        btn btn-{props.btn} {props.size}
      </span>
    </h2>
    <div className={"button-wrapper"}>
      <BrandA
        href={"#"}
        className={`btn btn-${props.btn} ${props.size ?? ""}`}
      >
        Default
      </BrandA>

      {!props.displayOne && (
        <>
          <BrandA className={`btn btn-${props.btn} ${props.size ?? ""} hover`}>Hover</BrandA>
          <BrandA className={`btn btn-${props.btn} ${props.size ?? ""} active`}>Active</BrandA>
          <BrandA
            className={`btn btn-${props.btn} ${props.size ?? ""}`}
            disabled={true}
          >
            Disabled
          </BrandA>
          <BrandA
            className={`btn btn-${props.btn} ${props.size ?? ""}`}
            loading={true}
          >
            Loading
          </BrandA>
        </>
      )}
    </div>
  </div>
);

export default BrandStyles;
