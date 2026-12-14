import { UserMessage, UserMessageMinimalProjection } from "../http/protocol";
import { UserAction, UserActionTypes } from "../user/UserActions";
import { MessageActions, MessageActionType } from "./MessageActions";
import { MESSAGES_PAGE_LIMIT } from "./constants";

export enum MessageStatus {
  INITIAL,
  LOADING,
  DONE,
  ERROR,
}
export interface MessageState {
  messages?: UserMessageMinimalProjection[];
  unread?: number;
  toasts?: UserMessage[];
  status?: MessageStatus;
  hasMore?: boolean;
  currentOffset?: number;
}

const initialState = {
  status: MessageStatus.INITIAL,
  messages: [],
  toasts: [],
  hasMore: false,
  currentOffset: 0,
  unread: 0,
};

export function messageReducer(state: MessageState = initialState, action: MessageActions | UserAction): MessageState {
  switch (action.type) {
    case UserActionTypes.BALANCE_RESPONSE: {
      let messages: UserMessageMinimalProjection[] = (state.messages ?? []).concat();
      if (action.response.messages && action.response.messages.length > 0) {
        messages = action.response.messages.concat(messages);
      }
      //remove duplicate messages:
      const ids = messages.map((o) => o.id);
      const filtered = messages.filter(({ id }, index) => !ids.includes(id, index + 1));
      // Deliberately does not touch `status`: this poll runs on a timer for every logged-in player,
      // and reporting an unrelated in-flight request as finished would re-enable a paging control at
      // an offset that has not advanced — appending the same page twice and stranding the pages after it.
      return { ...state, messages: filtered, toasts: action.response.messages };
    }
    case MessageActionType.ERROR:
      return { ...state, status: MessageStatus.ERROR };
    case MessageActionType.MESSAGES_REQUEST:
      return { ...state, status: MessageStatus.LOADING };
    case MessageActionType.MESSAGES_RESPONSE:
      return {
        ...state,
        status: MessageStatus.DONE,
        messages: action.messages,
        unread: action.unread,
        // The endpoint carries no paging metadata, so a full page is the only signal another may exist.
        hasMore: action.messages.length === MESSAGES_PAGE_LIMIT,
        currentOffset: MESSAGES_PAGE_LIMIT,
      };
    case MessageActionType.MESSAGES_APPEND:
      return {
        ...state,
        status: MessageStatus.DONE,
        messages: [...(state.messages || []), ...action.messages],
        unread: action.unread,
        hasMore: action.messages.length === MESSAGES_PAGE_LIMIT,
        currentOffset: (state.currentOffset || 0) + MESSAGES_PAGE_LIMIT,
      };
    case MessageActionType.MARK_READ: {
      const message = action.message;
      const messagesHeld: UserMessageMinimalProjection[] = state.messages ?? [];
      const index = messagesHeld.findIndex((m: UserMessageMinimalProjection) => m.id == action.message.id);
      if (index != -1) {
        const messages: UserMessageMinimalProjection[] = messagesHeld.concat();
        messages.splice(index, 1, message);
        const unreadCount = messages.filter((m) => !m.read).length;
        return {
          ...state,
          messages: messages,
          unread: unreadCount,
        };
      }
      return state;
    }
    case MessageActionType.MARK_ALL_AS_READ: {
      const updatedMessages: UserMessageMinimalProjection[] = (state.messages || []).map((message: UserMessageMinimalProjection) => {
        return {
          ...message,
          read: true,
        };
      });
      return { ...state, messages: updatedMessages, unread: 0 };
    }
    case MessageActionType.SET_UNREAD_MESSAGES: {
      return { ...state, unread: action.unread };
    }
    default:
      return state;
  }
}
