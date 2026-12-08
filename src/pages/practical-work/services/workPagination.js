export const worksPerPage = 6;

export function paginateWorks(works, requestedPage) {
  const lastPage = Math.max(1, Math.ceil(works.length / worksPerPage));
  const page = Number.isInteger(requestedPage)
    ? Math.min(lastPage, Math.max(1, requestedPage))
    : 1;
  const start = (page - 1) * worksPerPage;

  return { page, items: works.slice(start, start + worksPerPage) };
}
