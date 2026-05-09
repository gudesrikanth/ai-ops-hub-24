import React from "react";
import { Send, StopCircle } from "lucide-react";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";

/**
 * Sticky chat composer with Enter-to-send and abort button while streaming.
 */
export default function ChatComposer({
  value,
  onChange,
  onSend,
  onStop,
  streaming,
  placeholder = "Type a message…",
  testIdPrefix = "composer",
  rightSlot = null,
}) {
  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onSend();
    }
  };

  return (
    <div className="sticky bottom-0 border-t border-border/70 bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4 py-3">
      <div className="max-w-3xl mx-auto flex items-end gap-2">
        <Textarea
          data-testid={`${testIdPrefix}-textarea`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKey}
          placeholder={placeholder}
          rows={2}
          className="min-h-[44px] max-h-[180px] resize-none"
        />
        {rightSlot}
        {streaming ? (
          <Button variant="secondary" onClick={onStop} className="gap-2" data-testid={`${testIdPrefix}-stop-button`}>
            <StopCircle className="h-4 w-4" /> Stop
          </Button>
        ) : (
          <Button onClick={onSend} className="gap-2" data-testid={`${testIdPrefix}-send-button`}>
            <Send className="h-4 w-4" /> Send
          </Button>
        )}
      </div>
    </div>
  );
}
