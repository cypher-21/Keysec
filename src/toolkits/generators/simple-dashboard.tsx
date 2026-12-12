/** Minimal shared building blocks for generator dashboards: values, and label/value rows.
 *  Copying is handled once by the executor's output toolbar, so no copy buttons here. */

export function ValueList({ values }: { values: string[] }) {
  return (
    <div className="space-y-2">
      {values.map((value, i) => (
        <div key={i} className="rounded-lg border border-border bg-background px-3 py-2">
          <code className="break-all font-mono text-sm text-foreground">{value}</code>
        </div>
      ))}
    </div>
  );
}

/** Simple label/value rows for the few facts that matter. */
export function StatRows({ rows }: { rows: Array<[string, string | number]> }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      {rows.map(([label, value]) => (
        <div className="contents" key={label}>
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 break-words font-medium text-foreground">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
