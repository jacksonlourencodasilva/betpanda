// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const FB: any;

export class FacebookApi {
  private appId?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private callback: (res: any) => void = () => {
    // Default no-op callback
  };

  constructor(appId?: string) {
    this.appId = appId;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  login(): Promise<any> {
    if (this.isEnabled()) {
      return new Promise((res) => {
        FB.login(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (auth: any) => {
            res(auth);
          },
          { scope: "email,public_profile" },
        );
      });
    } else {
      return Promise.resolve();
    }
  }

  isEnabled() {
    return this.appId && this.appId != "";
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  init(statusCallback: (status: any) => void): Promise<any> {
    if (!this.isEnabled()) {
      return Promise.resolve("FB disabled");
    }
    this.callback = statusCallback;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return new Promise<any>((resolve) => {
      try {
        const id = "facebook-jssdk";
        const ref = document.getElementsByTagName("script")[0];

        if (document.getElementById(id)) {
          return;
        }

        const js = document.createElement("script");
        js.id = id;
        js.async = true;
        js.src = "https://connect.facebook.net/en_US/sdk.js";

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (ref as any).parentNode.insertBefore(js, ref);

        js.onload = (results) => {
          try {
            this.initSDK();
            resolve(results);
          } catch (e) {
            this.appId = undefined;
            resolve({});
          }
        };
      } catch (e) {
        this.appId = undefined;
        resolve({});
      }
    });
  }

  initSDK() {
    FB.init({
      appId: this.appId,
      xfbml: true,
      version: "v4.0",
    });
    this.setCallback();
  }

  setCallback() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    FB.getLoginStatus((response: any) => {
      this.callback(response);
    });
  }
}
