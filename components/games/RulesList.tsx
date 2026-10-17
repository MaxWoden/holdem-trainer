// Список правил игры. Используется и на полной странице правил, и в модалке.
export function RulesList({
  rules,
  className = "",
}: {
  rules: string[];
  className?: string;
}) {
  return (
    <ol className={`list-decimal space-y-3 text-muted ${className}`}>
      {rules.map((rule) => (
        <li key={rule}>{rule}</li>
      ))}
    </ol>
  );
}
