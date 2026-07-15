// Shared Prisma `select` for nested `user` relations. Never `include: { user: true }` —
// that also returns the bcrypt password hash and hashed refresh token in API responses.
export const safeUserSelect = {
    id: true,
    name: true,
    mobile: true,
    email: true,
    status: true
};
