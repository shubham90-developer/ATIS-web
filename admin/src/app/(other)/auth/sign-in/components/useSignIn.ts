'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import * as yup from 'yup'
import { yupResolver } from '@hookform/resolvers/yup'

import { useNotificationContext } from '@/context/useNotificationContext'
import { useResendOtpMutation, useRoleLoginMutation, useVerifyOtpMutation } from '@/store/roleApi' // apna path check karo
import { setCredentials } from '@/store/authSlice'
import { useAppDispatch } from '@/hooks/useAppDispatch'

const loginFormSchema = yup.object({
  username: yup.string().trim().required('Username is required'),
  password: yup.string().required('Password is required'),
})

type LoginFormFields = yup.InferType<typeof loginFormSchema>

const useSignIn = () => {
  const [loginUser, { isLoading }] = useRoleLoginMutation()
  const [verifyCode, { isLoading: isVerifying }] = useVerifyOtpMutation()
  const [resendCode, { isLoading: isResending }] = useResendOtpMutation()
  // set after the password is accepted; shows the OTP screen
  const [challenge, setChallenge] = useState<{ otpId: string; email: string } | null>(null)
  const dispatch = useAppDispatch()
  const router = useRouter()
  const { showNotification } = useNotificationContext()

  const { control, handleSubmit } = useForm<LoginFormFields>({
    resolver: yupResolver(loginFormSchema),
    defaultValues: { username: '', password: '' },
  })

  const showError = (error: any, fallback: string) => showNotification({ message: error?.data?.message || fallback, variant: 'danger' })

  const login = handleSubmit(async (values) => {
    try {
      setChallenge(await loginUser(values).unwrap())
      showNotification({ message: 'Verification code sent to your email', variant: 'success' })
    } catch (error: any) {
      showError(error, 'Login failed')
    }
  })

  const verify = async (otp: string) => {
    if (!challenge) return
    try {
      const { token, user } = await verifyCode({ otpId: challenge.otpId, otp }).unwrap()

      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(user))

      dispatch(
        setCredentials({
          token,
          // @ts-ignore
          user,
        }),
      )

      showNotification({ message: 'Login successful', variant: 'success' })
      router.push('/dashboard')
    } catch (error: any) {
      showError(error, 'Verification failed')
    }
  }

  const resend = async () => {
    if (!challenge) return
    try {
      await resendCode({ otpId: challenge.otpId }).unwrap()
      showNotification({ message: 'A new code has been sent', variant: 'success' })
    } catch (error: any) {
      showError(error, 'Could not resend the code')
    }
  }

  const back = () => setChallenge(null)

  return { loading: isLoading, verifying: isVerifying, resending: isResending, challenge, login, verify, resend, back, control }
}

export default useSignIn
