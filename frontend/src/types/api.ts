export type ChatType = 'DIRECT' | 'GROUP';
export type MemberRole = 'OWNER' | 'ADMIN' | 'MEMBER';
export type FeedbackRating = 'UP' | 'DOWN';

export interface User {
  id: string;
  email: string;
  username: string;
  primaryLanguage: string;
  avatarUrl: string | null;
  lastSeenAt?: string | null;
  createdAt?: string;
}

export interface ChatMemberSummary {
  id: string;
  chatId: string;
  userId: string;
  role: MemberRole;
  joinedAt: string;
  lastReadMessageId: string | null;
  user: Pick<User, 'id' | 'username' | 'avatarUrl' | 'primaryLanguage'>;
}

export interface Translation {
  id: string;
  messageId: string;
  targetLanguage: string;
  translatedContent: string;
  provider: string;
  createdAt: string;
  upvotes: number;
  downvotes: number;
  myRating: FeedbackRating | null;
}

export interface ReactionGroup {
  emoji: string;
  count: number;
  userIds: string[];
  mine: boolean;
}

export interface MessageParent {
  id: string;
  content: string;
  sourceLanguage: string;
  deletedAt: string | null;
  sender: { id: string; username: string } | null;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string | null;
  parentId: string | null;
  content: string;
  sourceLanguage: string;
  createdAt: string;
  updatedAt: string;
  editedAt: string | null;
  deletedAt: string | null;
  sender: { id: string; username: string; avatarUrl: string | null } | null;
  parent: MessageParent | null;
  translations: Translation[];
  reactions: ReactionGroup[];
  deliveredTo: string[];
  readBy: string[];
}

export interface Chat {
  id: string;
  type: ChatType;
  name: string | null;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
  members: ChatMemberSummary[];
  lastMessage?: Message | null;
  unreadCount?: number;
}

export interface TranslateResult {
  messageId: string;
  translationId: string | null;
  sourceLanguage: string;
  targetLanguage: string;
  translatedContent: string;
  cached: boolean;
  upvotes: number;
  downvotes: number;
  myRating: FeedbackRating | null;
}

export interface FeedbackResult {
  translationId: string;
  messageId: string;
  chatId: string;
  upvotes: number;
  downvotes: number;
  myRating: FeedbackRating | null;
}

export interface ReactionUpdatePayload {
  messageId: string;
  reactions: ReactionGroup[];
  change?: { type: 'add' | 'remove'; userId: string; emoji: string };
}

export interface MessageDeletedPayload {
  id: string;
  chatId: string;
  deletedAt: string;
}

export interface MessageDeliveredPayload {
  chatId: string;
  userId: string;
  messageIds: string[];
  deliveredAt: string;
}

export interface ChatReadPayload {
  chatId: string;
  userId: string;
  lastReadMessageId: string;
}

export interface TranslationFeedbackBroadcast {
  translationId: string;
  messageId: string;
  upvotes: number;
  downvotes: number;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
}

export interface Paginated<T> {
  items: T[];
  nextCursor: string | null;
}
