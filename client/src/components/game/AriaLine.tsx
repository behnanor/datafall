import { memo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { getUiIcon } from "@/lib/uiArt";

/** ARIA's face, used wherever she speaks. */
export const AriaPortrait = ({ size = 38, className = "" }: { size?: number; className?: string }) => (
  <span className={`df-aria ${className}`} style={{ width: size, height: size }} aria-hidden><img src={getUiIcon("aria")} alt="" draggable={false} /></span>
);

// v1.05 new flow: one short ARIA line (quests, chapter boss intros).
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
          <AriaPortrait />
          <p className="text-[13px] leading-snug text-cyan-50"><b className="font-display tracking-wider text-cyan-300">ARIA</b> {text}</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
});
