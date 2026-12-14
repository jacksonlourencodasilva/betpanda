import clsx from "clsx";
import * as React from "react";
import { useCallback, useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useParams } from "react-router-dom";
import { UserMessage } from "../http/protocol";
import { getContainer } from "../ioc/IOCSetup";
import { markRead } from "../messages/MessageActions";
import { sanitizeInline, sanitizeRichText } from "@utils/sanitize";
import { formatDate } from "@utils/date";

const MessageView: React.FC = () => {
  const dispatch = useDispatch();
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 });
  const [hasNoImage, setHasNoImage] = useState(false);
  const [message, setMessage] = useState<UserMessage>();
  const [error, setError] = useState(false);
  const { id } = useParams<{ id: string }>();

  const fetchMessage = useCallback(
    async (id: string) => {
      try {
        const response = await getContainer().getMessageService().getMessageAndMarkAsRead(Number(id));
        if (response) {
          setMessage(response);
        }

        if (response && markRead) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          dispatch(markRead(response) as any);
        }

        if (response?.imageUrl == "" || response?.imageUrl == undefined) {
          setHasNoImage(true);
        }
      } catch (e) {
        setError(true);
      }
    },
    [dispatch],
  );

  useEffect(() => {
    window.scroll(0, 0);
    if (id) {
      fetchMessage(id);
    }
  }, [id, fetchMessage]);

  useEffect(() => {
    if (message?.imageUrl) {
      const img = new Image();
      img.src = message.imageUrl;
      img.onload = () => {
        setImageLoaded(true);
        setImageDimensions({
          width: img.naturalWidth,
          height: img.naturalHeight,
        });
      };

      return () => {
        img.onload = null;
      };
    }
  }, [message]);

  if (error) {
    return (
      <div className={"message-view error"}>
        <div className={"message-header"}>
          <div className={"back-container"}>
            <Link
              to="/account/messages"
              className={"back"}
            >
              <i className={"material-icons"}>arrow_back</i>
            </Link>
          </div>
        </div>

        <div className={clsx("message-body", "error")}>
          <div className="messsage-text-container">
            <p>Error loading message</p>
          </div>
        </div>
      </div>
    );
  }

  if (hasNoImage) {
    return (
      <div className={"message-view no-image"}>
        <div className={"message-header"}>
          <div className={"back-container"}>
            <Link
              to="/account/messages"
              className={"back"}
            >
              <i className={"material-icons"}>arrow_back</i>
            </Link>
          </div>
          <div className={"message-date"}>
            <time>{formatDate(message?.created)}</time>
          </div>
        </div>

        <div className={clsx("message-body", "no-image")}>
          <div className="messsage-text-container">
            <h2 dangerouslySetInnerHTML={{ __html: sanitizeInline(message?.title ?? "") }} />
            {message?.showPreambleInMessage && (
              <div
                className="message-preamble"
                dangerouslySetInnerHTML={{ __html: sanitizeInline(message?.preamble ?? "") }}
              />
            )}
            <div dangerouslySetInnerHTML={{ __html: sanitizeRichText(message?.message ?? "") }} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={"message-view"}>
      <div className={"message-header"}>
        <div className={"back-container"}>
          <Link
            to="/account/messages"
            className={"back"}
          >
            <i className={"material-icons"}>arrow_back</i>
          </Link>
        </div>
        <div className={"message-date"}>
          <time>{formatDate(message?.created)}</time>
        </div>
      </div>

      <div className={clsx("message-body", message?.imageUrl ? "has-image" : "has-no-image")}>
        <div
          className="messsage-image-container"
          style={{ height: imageLoaded ? "auto" : `${(imageDimensions.height / imageDimensions.width) * 100}%` }}
        >
          {!imageLoaded && message?.imageUrl && (
            <div
              className="img-skeleton"
              style={{ height: "100%" }}
            />
          )}
          {imageLoaded && (
            <div className={clsx("message-image", { "image-loaded": imageLoaded })}>
              <img
                src={message?.imageUrl}
                alt={message?.title}
              />
            </div>
          )}
        </div>
        <div className="messsage-text-container">
          <h2 dangerouslySetInnerHTML={{ __html: sanitizeInline(message?.title ?? "") }} />
          {message?.showPreambleInMessage && (
            <div
              className="message-preamble"
              dangerouslySetInnerHTML={{ __html: sanitizeInline(message?.preamble ?? "") }}
            />
          )}
          <div dangerouslySetInnerHTML={{ __html: sanitizeRichText(message?.message ?? "") }} />
        </div>
      </div>
    </div>
  );
};

export default MessageView;
