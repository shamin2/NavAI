import { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  AlertCircle,
  LoaderCircle,
  ArrowUpRight
} from "lucide-react";
import PlanningTabs from "../PlanningTabs/PlanningTabs";
import ChatInput from "../ChatInput/ChatInput";
import ChatMessages from "../ChatMessages/ChatMessages";
import ManualPlanner from "../ManualPlanner/ManualPlanner";
import type { PlanningMode } from "../../types/planning";
import type { ChatMessage } from "../../types/chat";
import type { ManualPlanRequest } from "../../types/plan";
import styles from "./TripAssistant.module.scss";

const suggestedPrompts = [
  "Take me from MUN to Avalon Mall",
  "Find a coffee stop between MUN and Avalon Mall",
  "Plan a trip from downtown St. John's to the airport"
];

interface TripAssistantProps {
  messages: ChatMessage[];
  loading: boolean;
  error: string;
  onSend: (message: string) => Promise<void>;
  onManualPlan: (request: ManualPlanRequest) => Promise<void>;
}

function TripAssistant({
  messages,
  loading,
  error,
  onSend,
  onManualPlan
}: TripAssistantProps) {
  const [mode, setMode] = useState<PlanningMode>("ai");
  const [message, setMessage] = useState("");
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const content = contentRef.current;

    if (content && mode === "ai") {
      content.scrollTop = content.scrollHeight;
    }
  }, [messages, loading, error, mode]);

  function handleSend() {
    if (!message.trim() || loading) return;

    void onSend(message);
    setMessage("");
  }

  function handleModeChange(nextMode: PlanningMode) {
    if (!loading) {
      setMode(nextMode);
    }
  }

  return (
    <section className={styles.assistant}>
      <div className={styles.header}>
        <Sparkles size={20} />
        <h3>AI Assistant</h3>
      </div>

      <PlanningTabs mode={mode} onChange={handleModeChange} />

      <div className={styles.content} ref={contentRef}>
        {mode === "ai" ? (
          <>
            {messages.length === 0 ? (
              <div className={styles.welcome}>
                <div className={styles.welcomeIcon}>
                  <Sparkles size={28} />
                </div>

                <h3>Let's plan your journey.</h3>
                <p>
                  Tell NavAI where you want to go, including any stops along the way.
                </p>

                <div className={styles.suggestions}>
                  {suggestedPrompts.map(prompt => (
                    <button key={prompt} onClick={() => setMessage(prompt)}>
                      <span>{prompt}</span>
                      <ArrowUpRight size={15} />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <ChatMessages messages={messages} />
            )}

            {loading && (
              <div className={styles.loading} role="status">
                <LoaderCircle size={20} />
                <div>
                  <h4>Planning your journey...</h4>
                  <p>Finding locations and preparing your route.</p>
                </div>
              </div>
            )}
          </>
        ) : (
          <ManualPlanner
            loading={loading}
            onPlan={onManualPlan}
          />
        )}

        {error && (
          <div className={styles.error} role="alert">
            <AlertCircle size={18} />
            <p>{error}</p>
          </div>
        )}
      </div>

      {mode === "ai" && (
        <ChatInput
          message={message}
          onChange={setMessage}
          onSend={handleSend}
          disabled={loading}
        />
      )}
    </section>
  );
}

export default TripAssistant;