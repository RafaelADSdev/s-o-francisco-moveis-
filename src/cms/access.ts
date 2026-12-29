import type { AccessArgs } from 'payload'

export const adminOnly = ({ req }: AccessArgs) => req.user?.role === 'admin'

export const staff = ({ req }: AccessArgs) => req.user?.role === 'admin' || req.user?.role === 'editor'

export const deny = () => false
