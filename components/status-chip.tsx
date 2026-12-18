import { Icon, type IconName } from "@/components/icons";
import { STATUS, type Campaign } from "@/lib/campaigns";

const LOOK: Record<Campaign["status"], { icon: IconName; style: string }> = {
  scheduled: { icon: "send", style: "bg-accent text-ink" },
  sending: { icon: "send", style: "bg-accent text-ink" },
  sent: { icon: "check", style: "bg-ok text-white" },
  cancelled: { icon: "undo", style: "bg-wash text-ink" },
  stopped: { icon: "close", style: "bg-ink text-white" },
};

export function StatusChip({ status }: { status: Campaign["status"] }) {
  const { icon, style } = LOOK[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full py-1 pr-3.5 pl-2.5 text-sm font-bold ${style}`}>
      <Icon name={icon} className="size-4" />
      {STATUS[status]}
    </span>
  );
}
