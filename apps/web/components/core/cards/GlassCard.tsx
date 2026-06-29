import { BaseCard } from "./BaseCard";

type Props = React.ComponentProps<typeof BaseCard>;

export function GlassCard(props: Props) {
  return <BaseCard variant="glass" {...props} />;
}
