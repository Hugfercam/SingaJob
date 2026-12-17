export function ClientAvatar({ name, large = false }: { name: string; large?: boolean }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("");
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-accent-soft font-display font-semibold text-brand ${large ? "size-14 text-xl @xl:size-20 @xl:text-3xl" : "size-10 text-base"}`}
    >
      {initials.toUpperCase()}
    </span>
  );
}
