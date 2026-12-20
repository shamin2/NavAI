import { Sparkles, UserRound } from "lucide-react";
import type { ChatMessage } from "../../types/chat";
import styles from "./ChatMessages.module.scss";

interface ChatMessagesProps {
  messages: ChatMessage[];
}

function ChatMessages({ messages }: ChatMessagesProps) {
  return (
    <div className={styles.messages} aria-live="polite">
      {messages.map(message => (
        <div
          key={message.id}
          className={`${styles.message} ${
            message.role === "user" ? styles.user : styles.assistant
          }`}
        >
          <div className={styles.author}>
            {message.role === "user" ? (
              <UserRound size={14} />
            ) : (
              <Sparkles size={14} />
            )}

            <span>{message.role === "user" ? "You" : "NavAI"}</span>
          </div>

          <p>{message.content}</p>
        </div>
      ))}
    </div>
  );
}

export default ChatMessages;