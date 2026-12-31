'use client'

import logo from '@/assets/images/logo.webp'
import { useNotificationContext } from '@/context/useNotificationContext'
import { roleApi } from '@/store/roleApi'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import React, { useState } from 'react'
import { Button, Form } from 'react-bootstrap'

type Step = 'email' | 'otp' | 'password'

const ForgotPassword = () => {
  const router = useRouter()
  const { showNotification } = useNotificationContext()
  const [sendCode, { isLoading: isSending }] = roleApi.useForgotPasswordMutation()
  const [verifyCode, { isLoading: isVerifying }] = roleApi.useVerifyResetOtpMutation()
  const [resetPassword, { isLoading: isSaving }] = roleApi.useResetPasswordMutation()

  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [otpId, setOtpId] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')

  const fail = (message: string) => showNotification({ message, variant: 'danger' })
  const done = (message: string) => showNotification({ message, variant: 'success' })

  const requestCode = async () => {
    try {
      const data = await sendCode({ email: email.trim() }).unwrap()
      setOtpId(data.otpId)
      setOtp('')
      setStep('otp')
      done('If this email is registered, a code has been sent')
    } catch (error: any) {
      fail(error?.data?.message || 'Something went wrong')
    }
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (step === 'email') {
      if (!email.trim()) return fail('Email is required')
      return requestCode()
    }

    try {
      if (step === 'otp') {
        if (otp.length !== 6) return fail('Enter the 6-digit code')
        const data = await verifyCode({ otpId, otp }).unwrap()
        setResetToken(data.resetToken)
        setStep('password')
        return
      }

      if (password.length < 8) return fail('Password must be at least 8 characters')
      if (password !== confirm) return fail('Passwords do not match')
      await resetPassword({ resetToken, newPassword: password }).unwrap()
      done('Password changed. Please sign in.')
      router.push('/auth/sign-in')
    } catch (error: any) {
      fail(error?.data?.message || 'Something went wrong')
    }
  }

  return (
    <div className="vh-100 d-flex align-items-center justify-content-center bg-white p-4">
      <div style={{ maxWidth: '400px', width: '100%' }}>
        <div className="mb-4 text-center">
          <Image src={logo} height={80} alt="logo" />
        </div>
        <h3 className="fw-bold text-center">Forgot Password</h3>
        <p className="text-muted text-center mb-4">
          {step === 'email' && 'Enter your account email to get a code'}
          {step === 'otp' && 'Enter the 6-digit code sent to your email'}
          {step === 'password' && 'Set your new password'}
        </p>

        <Form noValidate onSubmit={onSubmit}>
          {step === 'email' && (
            <Form.Group className="mb-3" controlId="email">
              <Form.Label>Email</Form.Label>
              <Form.Control type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter email" autoComplete="email" />
            </Form.Group>
          )}

          {step === 'otp' && (
            <Form.Group className="mb-3" controlId="otp">
              <Form.Label>Verification code</Form.Label>
              <Form.Control
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="6-digit code"
              />
            </Form.Group>
          )}

          {step === 'password' && (
            <>
              <Form.Group className="mb-3" controlId="newPassword">
                <Form.Label>New password</Form.Label>
                <Form.Control type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
              </Form.Group>
              <Form.Group className="mb-3" controlId="confirmPassword">
                <Form.Label>Confirm password</Form.Label>
                <Form.Control type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
              </Form.Group>
            </>
          )}

          <div className="d-grid">
            <Button type="submit" variant="primary" disabled={isSending || isVerifying || isSaving}>
              {isSending || isVerifying || isSaving
                ? 'Please wait...'
                : step === 'email'
                  ? 'Send Code'
                  : step === 'otp'
                    ? 'Verify Code'
                    : 'Change Password'}
            </Button>
          </div>
        </Form>

        <div className="d-flex justify-content-between mt-3">
          <Link href="/auth/sign-in">Back to sign in</Link>
          {step === 'otp' && (
            <Button variant="link" className="p-0" disabled={isSending} onClick={requestCode}>
              Resend code
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

export default ForgotPassword
