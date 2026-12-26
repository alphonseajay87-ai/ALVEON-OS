import styles from "./StatCard.module.css";
import clsx from "clsx";

interface Props {
  label: string;
  value: string | number;
  unit?: string;
  status?: "online" | "offline" | "idle" | "warning";
}

export function StatCard({ label, value, unit, status = "idle" }: Props) {
  return (
    <div className={clsx(styles.card, "glass-panel-subtle")}>
      <div className={styles.header}>
        <span className={styles.label}>{label}</span>
        <span className={clsx("status-dot", status)} />
      </div>
      <div className={styles.valueRow}>
        <span className={styles.value}>{value}</span>
        {unit && <span className={styles.unit}>{unit}</span>}
      </div>
    </div>
  );
}