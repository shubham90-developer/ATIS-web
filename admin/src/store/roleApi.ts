import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { usePathname } from 'next/navigation'
import { MENU_ITEMS } from '@/assets/data/menu-items'
import type { RootState } from '@/store'

export interface IRole {
  _id: string
  role: string
  username: string
  email?: string
  status: boolean
  permissions: string[]
  isSuperAdmin: boolean
  createdAt?: string
  updatedAt?: string
}

export interface RolePayload {
  role: string
  username: string
  email?: string
  password?: string
  status: boolean
  permissions: string[]
}

export interface LoginPayload {
  username: string
  password: string
}

interface ApiResponse<T> {
  success: boolean
  statusCode: number
  message: string
  data: T
}

export const roleApi = createApi({
  reducerPath: 'roleApi',

  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState)?.auth?.token
      if (token) headers.set('authorization', `Bearer ${token}`)
      return headers
    },
  }),

  tagTypes: ['Role'],

  endpoints: (builder) => ({
    // step 1: checks password and emails the code (no token yet)
    roleLogin: builder.mutation<{ otpId: string; email: string }, LoginPayload>({
      query: (body) => ({ url: '/role/login', method: 'POST', body }),
      transformResponse: (response: ApiResponse<{ otpId: string; email: string }>) => response.data,
    }),

    // step 2: code is correct, so we get the token
    verifyOtp: builder.mutation<{ token: string; user: IRole }, { otpId: string; otp: string }>({
      query: (body) => ({ url: '/role/verify-otp', method: 'POST', body }),
      transformResponse: (response: ApiResponse<{ token: string; user: IRole }>) => response.data,
    }),

    resendOtp: builder.mutation<void, { otpId: string }>({
      query: (body) => ({ url: '/role/resend-otp', method: 'POST', body }),
    }),

    forgotPassword: builder.mutation<{ otpId: string }, { email: string }>({
      query: (body) => ({ url: '/role/forgot-password', method: 'POST', body }),
      transformResponse: (response: ApiResponse<{ otpId: string }>) => response.data,
    }),

    verifyResetOtp: builder.mutation<{ resetToken: string }, { otpId: string; otp: string }>({
      query: (body) => ({ url: '/role/verify-reset-otp', method: 'POST', body }),
      transformResponse: (response: ApiResponse<{ resetToken: string }>) => response.data,
    }),

    resetPassword: builder.mutation<void, { resetToken: string; newPassword: string }>({
      query: (body) => ({ url: '/role/reset-password', method: 'POST', body }),
    }),

    getMe: builder.query<IRole, void>({
      query: () => '/role/me',
      transformResponse: (response: ApiResponse<IRole>) => response.data,
    }),

    getRoles: builder.query<IRole[], void>({
      query: () => '/role',
      transformResponse: (response: ApiResponse<IRole[]>) => response.data ?? [],
      providesTags: ['Role'],
    }),

    createRole: builder.mutation<IRole, RolePayload>({
      query: (body) => ({ url: '/role', method: 'POST', body }),
      transformResponse: (response: ApiResponse<IRole>) => response.data,
      invalidatesTags: ['Role'],
    }),

    updateRole: builder.mutation<IRole, { id: string; body: Partial<RolePayload> }>({
      query: ({ id, body }) => ({ url: `/role/${id}`, method: 'PATCH', body }),
      transformResponse: (response: ApiResponse<IRole>) => response.data,
      invalidatesTags: ['Role'],
    }),

    deleteRole: builder.mutation<void, string>({
      query: (id) => ({ url: `/role/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Role'],
    }),

    // endpoints me naya mutation
    changeCredentials: builder.mutation<IRole, { currentPassword: string; newUsername?: string; newEmail?: string; newPassword?: string }>({
      query: (body) => ({ url: '/role/change-credentials', method: 'PUT', body }),
      transformResponse: (response: ApiResponse<IRole>) => response.data,
      invalidatesTags: ['Role'],
    }),
  }),
})

export const {
  useRoleLoginMutation,
  useVerifyOtpMutation,
  useResendOtpMutation,
  useGetMeQuery,
  useGetRolesQuery,
  useCreateRoleMutation,
  useUpdateRoleMutation,
  useDeleteRoleMutation,
  useChangeCredentialsMutation,
} = roleApi

// current page ke add / edit / delete permission
export const useCan = () => {
  const pathname = usePathname()
  const { data: user } = useGetMeQuery()
  const page = MENU_ITEMS.find((i) => i.url && (pathname === i.url || pathname?.startsWith(`${i.url}/`)))
  const has = (action: string) => !!user?.isSuperAdmin || (!!page && !!user?.permissions.includes(`${page.key}:${action}`))

  return { canAdd: has('add'), canEdit: has('edit'), canDelete: has('delete') }
}
