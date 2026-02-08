export type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; code: string; error: string; warning?: never }
  | { success: false; warning: { code: string; message: string; data?: any }; code?: string; error?: string };
