// Define a more flexible type for DOM collections
type DOMCollection = NodeListOf<HTMLElement> | HTMLCollectionOf<HTMLElement> | HTMLElement[] | null;

export const slideNext = (sliderWrapper: HTMLElement | null) => {
  changeSlidePosition("", "beforeend", sliderWrapper);
  const sliderItemWidth = `${(sliderWrapper?.children[0] as HTMLElement)?.offsetWidth || 0}`;
  const item = sliderWrapper?.children[0] as HTMLElement;
  if (item) {
    item.style.marginLeft = `-${sliderItemWidth}px`;
  }
};

const changeSlidePosition = (marginLeft: string, position: InsertPosition, sliderWrapper: HTMLElement | null) => {
  const slideToChange = sliderWrapper?.children?.[0] as HTMLElement;
  if (slideToChange && sliderWrapper) {
    slideToChange.style.marginLeft = marginLeft;
    sliderWrapper.removeChild(slideToChange);
    sliderWrapper.insertAdjacentHTML(position, slideToChange.outerHTML);
  }
};

export const clickNext = (sliderWrapper: HTMLElement | null) => {
  const sliderItemWidth = `${(sliderWrapper?.children[0] as HTMLElement)?.offsetWidth || 0}`;
  const sliderWidthInteger = parseInt(sliderItemWidth, 10);
  if (sliderWrapper) {
    sliderWrapper.scrollLeft += sliderWidthInteger;
  }
};

export const clickPrev = (sliderWrapper: HTMLElement | null) => {
  const sliderItemWidth = `${(sliderWrapper?.children[0] as HTMLElement)?.offsetWidth || 0}`;
  const sliderWidthInteger = parseInt(sliderItemWidth, 10);
  if (sliderWrapper) {
    sliderWrapper.scrollLeft -= sliderWidthInteger;
  }
};

export const cloneSlideStart = (wrapper: HTMLElement | null) => {
  if (!wrapper) return;

  const childAmount = parseInt(wrapper.getAttribute("data-items-init") || "0");
  const itemCloned = wrapper.children?.[childAmount - 1]?.cloneNode(true) as HTMLElement;
  if (itemCloned) wrapper.prepend(itemCloned);

  const getItemClonedAppend = wrapper.children?.[wrapper.children.length - childAmount]?.cloneNode(true) as HTMLElement;
  if (getItemClonedAppend) wrapper.append(getItemClonedAppend);
};

export const slideTransform = (
  wrapper: DOMCollection,
  amountSlide: number,
  wrapperId?: string,
  resizing?: boolean,
  prev?: boolean,
  next?: boolean,
  slideTransformInit?: number,
) => {
  if (!wrapper || !amountSlide) return;

  for (let i = 0; i < wrapper.length; i++) {
    const element = wrapper[i];
    if (!element) continue;

    // Init Position
    if (element && wrapperId === undefined) {
      const slideWidth = getWidthSlide(wrapper, false, true);
      const totalTransform = slideWidth * amountSlide;
      element.style.transform = `translateX(${totalTransform}px)`;
      element.setAttribute("position", totalTransform.toString());
    }

    // Click Navigator Position
    if (element && wrapperId && !resizing) {
      // Skip while a wrap-around teleport is in progress to prevent stale-position races
      if (element.getAttribute("data-wrapping")) continue;

      const slideWidth = getWidthSlide(wrapper, false, true);
      const totalTransform = slideWidth * amountSlide;
      const getWrapperId = element.getAttribute("id");
      const getSlideActiveIndex = parseInt(element.getAttribute("slide-active") || "0");
      const getCurrPosition = parseInt(element.getAttribute("position") || "0");

      if (getWrapperId === wrapperId) {
        const getSliceItemInit = parseInt(element.getAttribute("data-items-init") || "0");

        if (getSlideActiveIndex === 0 && prev && !next) {
          element.setAttribute("data-wrapping", "true");
          const onWrapPrev = () => {
            element.removeEventListener("transitionend", onWrapPrev);
            clearTimeout(wrapPrevFallback);
            element.style.removeProperty("transition");
            const getSlideActive = parseInt(element.getAttribute("slide-active") || "0");
            if (slideTransformInit) {
              const total = (getSlideActive + slideTransformInit) * slideWidth;
              element.style.transform = `translateX(${-total}px)`;
              element.setAttribute("position", (-total).toString());
            }
            element.removeAttribute("data-wrapping");
          };
          element.addEventListener("transitionend", onWrapPrev);
          const wrapPrevFallback = setTimeout(onWrapPrev, 500);
          element.setAttribute("slide-active", `${getSliceItemInit - 1}`);
          element.style.transition = `transform 400ms cubic-bezier(0.25, 1, 0.5, 1)`;
          element.style.transform = `translateX(${getCurrPosition - totalTransform}px)`;
        } else if (getSlideActiveIndex > 0 && prev && !next) {
          const getSlideActive = parseInt(element.getAttribute("slide-active") || "0");
          element.setAttribute("slide-active", `${getSlideActive - 1}`);
          element.setAttribute("position", (getCurrPosition - totalTransform).toString());
          element.style.transition = `transform 400ms cubic-bezier(0.25, 1, 0.5, 1)`;
          element.style.transform = `translateX(${getCurrPosition - totalTransform}px)`;
        } else if (getSlideActiveIndex < getSliceItemInit - 1 && getSlideActiveIndex >= 0 && next && !prev) {
          element.setAttribute("slide-active", `${getSlideActiveIndex + 1}`);
          element.setAttribute("position", (getCurrPosition - totalTransform).toString());
          element.style.transition = `transform 400ms cubic-bezier(0.25, 1, 0.5, 1)`;
          element.style.transform = `translateX(${getCurrPosition - totalTransform}px)`;
        } else if (getSlideActiveIndex === getSliceItemInit - 1 && next && !prev) {
          element.setAttribute("data-wrapping", "true");
          const onWrapNext = () => {
            element.removeEventListener("transitionend", onWrapNext);
            clearTimeout(wrapNextFallback);
            element.style.removeProperty("transition");
            element.style.transform = `translateX(${getCurrPosition + (getSliceItemInit - 1) * slideWidth}px)`;
            element.removeAttribute("data-wrapping");
          };
          element.addEventListener("transitionend", onWrapNext);
          const wrapNextFallback = setTimeout(onWrapNext, 500);
          element.setAttribute("slide-active", `0`);
          const total = (getSliceItemInit - 1) * slideWidth;
          element.setAttribute("position", `${getCurrPosition + total}`);
          element.style.transition = `transform 400ms cubic-bezier(0.25, 1, 0.5, 1)`;
          element.style.transform = `translateX(${getCurrPosition - totalTransform}px)`;
        }

        // Only check if wrapper has elements and first element has parentNode
        if (wrapper.length > 0 && wrapper[0]?.parentNode) {
          const parentNode = wrapper[0].parentNode as HTMLElement;
          if (parentNode?.classList?.contains("container-full-width")) {
            for (let a = 0; a < element.childNodes.length; a++) {
              const cNode = (element.childNodes[a] as HTMLElement)?.getAttribute("data-index-number");
              const getSlideActive = parseInt(element.getAttribute("slide-active") || "0");

              if (cNode) {
                if (parseInt(cNode) !== getSlideActive) {
                  (element.childNodes[a] as HTMLElement)?.classList.add("not-active");
                } else {
                  (element.childNodes[a] as HTMLElement)?.classList.remove("not-active");
                }
              }
            }
          }
        }
      }
    }

    if (element && wrapperId && resizing) {
      const getWrapperId = element.getAttribute("id");
      if (getWrapperId === wrapperId) {
        const slideWidth = getWidthSlide(wrapper, false, true);
        const totalTransform = slideWidth * amountSlide;
        element.style.transform = `translateX(${totalTransform}px)`;
        element.setAttribute("position", `${totalTransform}`);
      }
    }
  }
};

export const navigatePagination = (wrapper: HTMLElement | null) => {
  if (!wrapper) return;

  const slideActive = wrapper.getAttribute("slide-active");
  if (slideActive !== null) {
    const parentNodeWrapper = wrapper.parentNode as HTMLElement | null;
    const nextSibling = parentNodeWrapper?.nextSibling as HTMLElement | null;

    if (nextSibling?.childNodes) {
      for (let a = 0; a < nextSibling.childNodes.length; a++) {
        const index = parseInt(slideActive);
        let el = nextSibling.childNodes[index]?.firstChild as HTMLElement | null;

        // for navigation that is bottom of the slider
        if (nextSibling.querySelector(".splide-pagination")) {
          const allChildren = nextSibling.querySelector(".splide-pagination")?.childNodes;
          if (allChildren) {
            for (let i = 0; i < allChildren.length; i++) {
              (allChildren[i]?.firstChild as HTMLElement)?.classList?.remove("is-active");
            }
          }
          el = nextSibling.querySelector(".splide-pagination")?.childNodes?.[index]?.firstChild as HTMLElement | null;
        } else {
          const allChildren = nextSibling.childNodes;
          for (let i = 0; i < allChildren.length; i++) {
            (allChildren[i]?.firstChild as HTMLElement)?.classList?.remove("is-active");
          }
        }
        el?.classList?.add("is-active");
      }
    }
  }
};

export const prevNextArrowPosition = (wrapper: DOMCollection, marginLeft: boolean, marginRight: boolean) => {
  if (!wrapper) return;

  for (let i = 0; i < wrapper.length; i++) {
    const element = wrapper[i];
    if (!element) continue;

    const getWidth = getWidthSlide(wrapper, marginLeft, marginRight);
    const getSibling = element.nextElementSibling as HTMLElement | null;
    if (getSibling?.childNodes?.[0]) {
      const getNextButton = getSibling.childNodes[0]?.lastChild as HTMLElement | null;
      if (getNextButton?.classList?.contains("navigate-next")) {
        const getWidthButton = getNextButton.offsetWidth;
        getNextButton.style.left = `${getWidth - getWidthButton}px`;
      }
    }
  }
};

export const getWidthSlide = (wrapper: DOMCollection, marginLeft: boolean, marginRight: boolean): number => {
  let widthItem = 0;
  if (!wrapper) return widthItem;

  for (let i = 0; i < wrapper.length; i++) {
    const element = wrapper[i];
    if (!element?.children?.[0]) continue;

    const firstChild = element.children[0] as HTMLElement;
    const getWidth = firstChild.offsetWidth;
    const getStyleMarginLeft = getComputedStyle(firstChild).getPropertyValue("margin-left");
    const getStyleMarginRight = getComputedStyle(firstChild).getPropertyValue("margin-right");
    const leftmargin = marginLeft ? parseInt(getStyleMarginLeft) || 0 : 0;
    const rightmargin = marginRight ? parseInt(getStyleMarginRight) || 0 : 0;
    widthItem = leftmargin + rightmargin + getWidth;
  }
  return widthItem;
};
