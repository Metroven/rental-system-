export const tsh = (n: number | string) => 'Tsh ' + Number(n).toLocaleString('en-US');

/** True while a paid promotion is running. */
export const isFeatured = (p: { featuredUntil?: string | null }) =>
  !!p.featuredUntil && new Date(p.featuredUntil).getTime() > Date.now();
