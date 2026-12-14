import { HttpService } from "../http/HttpService";
import { ListMinimalUserMessageProjectionResponse, UserMessage } from "../http/protocol";
import { MESSAGES_PAGE_LIMIT } from "./constants";

export interface MessagePaginationParams {
  limit: number;
  offset: number;
  ascending: boolean;
}

export class MessageService {
  constructor(private http: HttpService) {}

  getMessages(
    params: MessagePaginationParams = { limit: MESSAGES_PAGE_LIMIT, offset: 0, ascending: false },
  ): Promise<ListMinimalUserMessageProjectionResponse> {
    return this.http.post("/messages/list", params);
  }
  getMessageAndMarkAsRead(id: number): Promise<UserMessage> {
    return this.http.get("/messages/" + id);
  }
  markRead(id: number): Promise<object> {
    return this.http.get("/messages/mark/read/" + id);
  }
  markAllAsRead(): Promise<object> {
    return this.http.get("/messages/mark/all-read");
  }
}
