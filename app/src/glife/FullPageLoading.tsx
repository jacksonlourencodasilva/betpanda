const fullPageLoadingStyle: React.CSSProperties = {
  position: "fixed",
  top: "0",
  left: "0",
  margin: "0",
  padding: "20vh 0",
  zIndex: "99999",
  background: "var(--main-background)",
  height: "100vh",
};

export const FullPageLoading = () => (
  <div
    className="js-loader"
    style={fullPageLoadingStyle}
  >
    <img
      src={window.GLOBAL_LOADER_IMAGE || "/preloader.png"}
      id="site-loader"
      width={window.GLOBAL_LOADER_WIDTH || "64px"}
      alt="loading spinner"
    />
  </div>
);
