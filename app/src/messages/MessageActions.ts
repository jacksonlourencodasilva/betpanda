import { Dispatch } from "redux";
import { UserMessage } from "../http/protocol";
import { getContainer } from "../ioc/IOCSetup";
import { MESSAGES_PAGE_LIMIT } from "./constants";
import { MessagePaginationParams } from "./MessageService";

export enum MessageActionType {
  MESSAGES_REQUEST = "@messages/request",
  ERROR = "@messages/error",
  MESSAGES_RESPONSE = "@messages/response",
  MESSAGES_APPEND = "@messages/append",
  MARK_READ = "@messages/markRead",
  MARK_ALL_AS_READ = "@messages/markAllAsRead",
  CLEAR_TOASTS = "@messages/clear-toasts",
  SET_UNREAD_MESSAGES = "@messages/set-unread-messages",
}

export type MessageActions =
  | { type: MessageActionType.MESSAGES_REQUEST }
  | { type: MessageActionType.ERROR; error: string }
  | { type: MessageActionType.MESSAGES_RESPONSE; messages: UserMessage[]; unread: number }
  | { type: MessageActionType.MESSAGES_APPEND; messages: UserMessage[]; unread: number }
  | { type: MessageActionType.MARK_READ; message: UserMessage }
  | { type: MessageActionType.MARK_ALL_AS_READ }
  | { type: MessageActionType.CLEAR_TOASTS }
  | { type: MessageActionType.SET_UNREAD_MESSAGES; unread: number };

export const clearToasts = () => ({ type: MessageActionType.CLEAR_TOASTS });

export const fetchMessages = (params?: MessagePaginationParams) => {
  return async (dispatch: Dispatch) => {
    dispatch({ type: MessageActionType.MESSAGES_REQUEST });
    try {
      const messages = await getContainer().getMessageService().getMessages(params);
      dispatch({ type: MessageActionType.MESSAGES_RESPONSE, messages: messages.messages, unread: messages.unreadMessages });
    } catch (e) {
      dispatch({ type: MessageActionType.ERROR, error: e });
    }
  };
};

export const loadMoreMessages = (offset: number) => {
  return async (dispatch: Dispatch) => {
    // The load-more button derives its disabled state from this status, so it has to be raised
    // before the request goes out or a second click lands on the same offset.
    dispatch({ type: MessageActionType.MESSAGES_REQUEST });
    try {
      const messages = await getContainer().getMessageService().getMessages({
        limit: MESSAGES_PAGE_LIMIT,
        offset: offset,
        ascending: false,
      });
      dispatch({
        type: MessageActionType.MESSAGES_APPEND,
        messages: messages.messages,
        unread: messages.unreadMessages,
      });
    } catch (e) {
      dispatch({ type: MessageActionType.ERROR, error: e });
    }
  };
};

export const markRead = (message: UserMessage) => {
  return { type: MessageActionType.MARK_READ, message: message };
};

export const markAllAsRead = () => {
  getContainer().getMessageService().markAllAsRead();
  return { type: MessageActionType.MARK_ALL_AS_READ };
};
