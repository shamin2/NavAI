import { ArrowUp } from "lucide-react";
import type { FormEvent } from "react";
import styles from "./ChatInput.module.scss";

interface ChatInputProps {
  message: string;
  onChange: (message: string) => void;
  onSend: () => void;
  disabled?: boolean;
}

function ChatInput({ message, onChange, onSend, disabled = false }: ChatInputProps) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (message.trim() && !disabled) {
      onSend();
    }
  }

  return (
    <form className={styles.inputContainer} onSubmit={handleSubmit}>
      <textarea
        value={message}
        onChange={event => onChange(event.target.value)}
        placeholder="Where would you like to go?"
        aria-label="Trip request"
        rows={2}
        maxLength={2000}
        disabled={disabled}
      />

      <button
        type="submit"
        disabled={disabled || !message.trim()}
        aria-label="Send message"
      >
        <ArrowUp size={20} />
      </button>
    </form>
  );
}

export default ChatInput;