import type { AIStatus } from "../../types";
import styles from "./AIPresence.module.css";
import clsx from "clsx";

interface Props {
  status: AIStatus;
}

const statusLabels: Record<AIStatus, string> = {
  idle: "Ready",
  thinking: "Thinking…",
  generating: "Generating…",
  speaking: "Speaking…",
  listening: "Listening…",
  disconnected: "Disconnected",
};

export function AIPresence({ status }: Props) {
  return (
    <div className={styles.wrapper}>
      <div
        className={clsx(
          styles.orb,
          styles[status],
          status !== "disconnected" && styles.active
        )}
      >
        <div className={styles.core} />
        <div className={styles.ring} />
        <div className={styles.ringOuter} />
      </div>
      <span className={styles.label}>{statusLabels[status]}</span>
    </div>
  );
}