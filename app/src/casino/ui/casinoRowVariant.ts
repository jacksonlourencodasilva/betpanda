import { Style } from "../../http/protocol";

// The variant class a games row carries. `Style.main` contributes none, so a main-variant row
// matches only `.games-list` and inherits the default tile aspect rather than a variant override.
// Lives apart from the row component so the stylesheet-pairing test can assert against the same
// mapping the row renders, instead of restating it.
export const rowVariantClass = (variant?: Style): string => (variant && variant !== Style.main ? variant : "");
