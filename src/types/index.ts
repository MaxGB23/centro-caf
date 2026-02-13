export type ActionWarning = {
  code: string;
  message: string;
  data?: any;
};

export type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; code: string; error: string; warning?: never }
  | { success: false; warning: ActionWarning; code?: string; error?: string };
