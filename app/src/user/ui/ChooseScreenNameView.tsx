import React from "react";
import "./ChooseScreenNameView.scss";
import { useSelector } from "react-redux";
import { Redirect } from "react-router";
import { AppState } from "../../RootReducer";
import { getLoggedIn } from "../../selectors/user-selectors";
import ChooseScreenNameForm from "./ChooseScreenNameForm";

export const ChooseScreenNameView = () => {
  const loggedIn = useSelector((app: AppState) => getLoggedIn(app));
  const screenNameSet = useSelector((app: AppState) => typeof app.user?.user?.attributes?.["screenName"] != "undefined");
  if (!loggedIn) {
    return (
      <Redirect
        to={"/poker"}
        push={true}
        path={"/poker"}
      />
    );
  }
  if (screenNameSet == true) {
    return <Redirect to={"/poker/play"} />;
  }
  return (
    <div
      className={"main-container"}
      id={"pageContainer"}
    >
      <div className={"choose-container"}>
        <header className={"top-container gradient"}>
          <h3>Choose your screen name</h3>

          <div className={"choose-form-container"}>
            <ChooseScreenNameForm />
          </div>
        </header>

        <footer className={"home-footer"}></footer>
      </div>
    </div>
  );
};

export default ChooseScreenNameView;
