export default function Spinner({ size = 18 }: { size?: number }) {
  return (
    <span
      role="status"
      aria-label="Загрузка"
      style={{ width: size, height: size }}
      className="inline-block shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
    />
  );
}