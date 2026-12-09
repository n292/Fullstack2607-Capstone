const MAX_PAGE = 1_000_000;

export function readPage(value) {
  if (!/^[1-9]\d*$/.test(value ?? "")) return 1;
  const number = Number(value);
  return Number.isSafeInteger(number) && number <= MAX_PAGE ? number : 1;
}

export function formatDate(value) {
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}