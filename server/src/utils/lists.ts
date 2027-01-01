/**
 * Everything still open, plus the most recent finished items. Lists then stay quick as history
 * grows, and nothing that needs an answer is ever left out.
 */
export async function openAndRecent<T extends { createdAt: Date }>(
  open: () => Promise<T[]>,
  finished: (take: number) => Promise<T[]>,
) {
  const [a, b] = await Promise.all([open(), finished(100)]);
  return [...a, ...b].sort((x, y) => y.createdAt.getTime() - x.createdAt.getTime());
}
