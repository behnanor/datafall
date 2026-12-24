import { memo } from "react";
import { Bot } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

// v1.05 new flow: one short ARIA line (quests, later chapter scenes). The portrait is a placeholder icon until
// the art lands; keep the component's props so the art can drop in without touching the callers.
export const AriaLine = memo(function AriaLine({ text, testId = "aria-line" }: { text: string | null; testId?: string }) {
  return (
    <AnimatePresence mode="wait">
      {text && (
        <motion.div
          key={text}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="flex items-start gap-2"
          data-testid={testId}
        >
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-cyan-300/60 bg-cyan-500/15">
            <Bot className="h-3.5 w-3.5 text-cyan-200" />
          </span>
          <p className="text-[13px] leading-snug text-cyan-50"><b className="font-display tracking-wider text-cyan-300">ARIA</b> {text}</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
});
