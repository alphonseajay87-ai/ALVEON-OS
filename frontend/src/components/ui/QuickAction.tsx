import { Link } from "react-router-dom";
import styles from "./QuickAction.module.css";

interface Props {
  to: string;
  icon: React.ReactNode;
  title: string;
  description: string;
}

export function QuickAction({ to, icon, title, description }: Props) {
  return (
    <Link to={to} className={styles.card}>
      <div className={styles.iconWrap}>{icon}</div>
      <div className={styles.content}>
        <h3 className={styles.title}>{title}</h3>
        <p className={styles.description}>{description}</p>
      </div>
    </Link>
  );
}