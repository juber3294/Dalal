export function getPagination(req) {
    const page = Math.max(Number(req.query.page ?? 1), 1);
    const limit = Math.min(Math.max(Number(req.query.limit ?? 20), 1), 100);
    return { page, limit, skip: (page - 1) * limit, take: limit };
}
export function getSearch(req, fallback = "") {
    return String(req.query.search ?? fallback).trim();
}
export function getSort(req, allowed, fallback = "createdAt") {
    const sortBy = String(req.query.sortBy ?? fallback);
    const sortOrder = String(req.query.sortOrder ?? "desc").toLowerCase() === "asc" ? "asc" : "desc";
    return {
        sortBy: allowed.includes(sortBy) ? sortBy : fallback,
        sortOrder
    };
}
