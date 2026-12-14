// The page size the messages endpoint is asked for. It lives apart from the service because the
// reducer measures received pages against it, and a reducer has no business importing the HTTP
// layer to read a number.
export const MESSAGES_PAGE_LIMIT = 20;
