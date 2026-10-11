type Props = {
  /** Una riga per gruppo di giorni, come `{ days: "Lun–ven", hours: "09:00–13:00, 15:00–19:00" }` */
  hours: { days: string; hours: string }[];
  className?: string;
};

/** Gli orari d'apertura: i giorni e le loro fasce, in una lista di definizioni. Nel piede e in Contatti */
export function Hours({ hours, className = "" }: Props) {
  return (
    <dl className={`grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 ${className}`}>
      {hours.map(({ days, hours }) => (
        <div key={days} className="contents">
          <dt>{days}</dt>
          <dd className="tabular-nums">{hours}</dd>
        </div>
      ))}
    </dl>
  );
}
