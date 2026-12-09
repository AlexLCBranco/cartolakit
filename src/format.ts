// Dates and times as people in Brazil read them, in Brasília time whatever the visitor's computer says.

const TZ = 'America/Sao_Paulo';

const dayTime = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** "9 de dezembro às 09:00" */
export function whenText(iso: string): string {
  const parts = Object.fromEntries(dayTime.formatToParts(Date.parse(iso)).map((p) => [p.type, p.value]));
  return `${parts.day} de ${parts.month} às ${parts.hour}:${parts.minute}`;
}
