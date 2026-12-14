import { useEffect, useState } from "react";
import { FadeInImage } from "../core/ui/molecules/FadeInImage/FadeInImage";
import { getContainer } from "../ioc/IOCSetup";
import { fetchUserLevelsPage } from "../contenful/ContentfulActions";
import { UserLevels, ImageObject } from "../contenful/types";
import "./UserLevelIcon.scss";

export interface UserLevelIconProps {
  currentLevel: number;
  wrapperClassName?: string;
}

export function UserLevelIcon({ currentLevel, wrapperClassName }: UserLevelIconProps) {
  const language = getContainer().getSettingsService().getActiveLocale().code;
  const [entries, setEntries] = useState<UserLevels[]>([]);

  const data: UserLevels | undefined = entries && entries.length > 0 ? entries[0] : undefined;
  const icons: ImageObject[] = data?.icons ?? [];

  useEffect(() => {
    const loadContent = async () => {
      fetchUserLevelsPage(language).then((i) => {
        setEntries(i);
      });
    };

    if (!entries.length && language) {
      loadContent();
    }
  }, [entries.length, language]);

  if (!icons || currentLevel == null) {
    return null;
  }

  const icon = icons[currentLevel];
  if (!icon) {
    return null;
  }

  // Normalize Strapi/Contentful difference so we always have file.url and optional title
  const normalizedIcon = !icon.file && icon.fields ? icon.fields : icon;
  const src = normalizedIcon.file?.url;
  const width = icon.fields?.file?.details?.image?.width ?? icon.file?.details?.image?.width;
  const height = icon.fields?.file?.details?.image?.height ?? icon.file?.details?.image?.height;

  if (!src) {
    return null;
  }

  const alt = normalizedIcon.title ?? `Current level icon for level ${currentLevel}`;

  return (
    <div className={wrapperClassName}>
      <FadeInImage
        width={width}
        height={height}
        src={src}
        alt={alt}
        className="user-level-icon icon"
      />
    </div>
  );
}

export default UserLevelIcon;
