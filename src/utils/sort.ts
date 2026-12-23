export const toTimestamp = (value?: string | null): number => {
  if (!value) return 0;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
};

export const sortByLatest = <T>(items: T[], getDate: (item: T) => string | null | undefined): T[] => {
  return [...items].sort((a, b) => toTimestamp(getDate(b)) - toTimestamp(getDate(a)));
};
