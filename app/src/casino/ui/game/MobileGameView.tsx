import clsx from "clsx";
import { useState } from "react";
import GameCloseButton from "../../../core/ui/molecules/GameCloseButton/GameCloseButton";
import { DefaultPageLoader } from "../../../DefaultPageLoader";
import { WidgetSlot } from "../../../core/ui/organisms/Widget/WidgetSlot";
import { WIDGET_SLOT_IDS } from "../../../core/ui/organisms/Widget/widgetSlotIds";

type MobileGameViewProps = {
  // Omitted while the launch-URL request is in flight; the header (with the
  // close button) still renders so the player can always escape.
  gameUrl?: string;
  gameName?: string;
  isLandscape: boolean;
  onClose: () => void;
};

function MobileGameView({ gameUrl, gameName, isLandscape, onClose }: MobileGameViewProps) {
  // Track which URL finished loading so a gameUrl change (e.g. fun ↔ real)
  // re-shows the loader without a separate effect — MobileGameView itself
  // does not unmount on URL change, so a plain boolean would stay stale.
  const [loadedUrl, setLoadedUrl] = useState<string | undefined>();
  const showLoader = !gameUrl || loadedUrl !== gameUrl;

  return (
    <div className={clsx("mobile-game-view", { "mobile-game-view--landscape": isLandscape })}>
      {/* Two side groups rather than bare children so future header controls
          slot into the correct side and space evenly, while the header itself
          keeps the groups pinned left vs right. */}
      <header className="mobile-game-view__header">
        <div className="mobile-game-view__header-group">
          <WidgetSlot slotId={WIDGET_SLOT_IDS.CASINO_GAME_HEADER} />
        </div>
        <div className="mobile-game-view__header-group">
          <GameCloseButton
            data-testid="casino-game-close-button-toolbar"
            onClose={onClose}
          />
        </div>
      </header>
      <div className="mobile-game-view__frame">
        {gameUrl && (
          <iframe
            key={gameUrl}
            title={gameName}
            className="mobile-game-view__iframe"
            src={gameUrl}
            onLoad={() => {
              setLoadedUrl(gameUrl);
            }}
          />
        )}
        {showLoader && (
          <div className="mobile-game-view__loader">
            <DefaultPageLoader />
          </div>
        )}
      </div>
    </div>
  );
}

export default MobileGameView;
