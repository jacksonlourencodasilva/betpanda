import { HttpService } from "../http/HttpService";
import { PlayerProfile } from "../http/protocol";

export interface PublicProfileOptions {
  previewMode?: boolean;
  periodDays?: number;
}

interface ProfileVisibilityData {
  isProfileVisible: boolean;
}

export class PublicProfileService {
  http: HttpService;

  constructor(http: HttpService) {
    this.http = http;
  }

  getPublicProfile(identifier: string, options?: PublicProfileOptions): Promise<PlayerProfile> {
    const params = new URLSearchParams();
    if (options?.previewMode) {
      params.set("previewMode", "true");
    }
    if (options?.periodDays !== undefined) {
      params.set("periodDays", String(options.periodDays));
    }
    const query = params.toString();
    return this.http.get(`/user/public-profile/${encodeURIComponent(identifier)}${query ? `?${query}` : ""}`);
  }

  getUserProfileVisibility(): Promise<ProfileVisibilityData> {
    return this.http.get(`/user/profile-visibility/`);
  }

  updateUserProfileVisibility(isProfileVisible: boolean): Promise<ProfileVisibilityData> {
    return this.http.put(`/user/profile-visibility/`, { isProfileVisible });
  }
}
