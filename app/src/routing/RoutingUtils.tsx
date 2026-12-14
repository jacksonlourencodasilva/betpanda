import React from "react";
import useGlifeCheckContextAndMode from "../glife/useGlifeCheckContextAndMode";
import useGlifeLoggedOut from "../glife/useGlifeLoggedOut";
import useMayaMiniAppLoggedOut from "../mayaminiapp/useMayaMiniAppLoggedOut";

const RoutingUtils: React.FC = () => {
  useMayaMiniAppLoggedOut();
  useGlifeLoggedOut();
  useGlifeCheckContextAndMode();

  return null;
};

export default RoutingUtils;
