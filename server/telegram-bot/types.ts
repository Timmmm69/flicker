import type { Context, SessionFlavor } from "grammy";
import type { Conversation, ConversationFlavor } from "@grammyjs/conversations";

// Session data structure for tracking conversation state
export interface SessionData {
  checkinData?: {
    clarity?: number;
    meaning?: number;
    recognition?: number;
    control?: number;
    energy?: number;
  };
  linkingCode?: string;
}

// Base context without conversation flavor
type BaseContext = Context & SessionFlavor<SessionData>;

// Define custom context type with session and conversation support
export type MyContext = BaseContext & ConversationFlavor<BaseContext>;
export type MyConversation = Conversation<MyContext>;
