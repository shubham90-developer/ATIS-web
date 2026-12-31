'use client'

import IconifyIcon from '@/components/wrappers/IconifyIcon'
import Link from 'next/link'
import React, { useState } from 'react'
import { Button, Form, InputGroup } from 'react-bootstrap'
import { Controller } from 'react-hook-form'
import useSignIn from './useSignIn' // apna path check karo

const LoginForm = () => {
  const { loading, verifying, resending, challenge, login, verify, resend, back, control } = useSignIn()
  const [showPassword, setShowPassword] = useState(false)
  const [otp, setOtp] = useState('')

  if (challenge) {
    return (
      <Form
        key="otp"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          verify(otp)
        }}>
        <Form.Group className="mb-3" controlId="otp">
          <Form.Label>Enter the code sent to {challenge.email}</Form.Label>
          <Form.Control
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="6-digit code"
            autoFocus
          />
        </Form.Group>

        <div className="d-grid">
          <Button type="submit" variant="primary" disabled={verifying || otp.length !== 6}>
            {verifying ? 'Verifying...' : 'Verify & Sign In'}
          </Button>
        </div>

        <div className="d-flex justify-content-between mt-3">
          <Button
            variant="link"
            className="p-0"
            onClick={() => {
              setOtp('')
              back()
            }}>
            Back
          </Button>
          <Button variant="link" className="p-0" disabled={resending} onClick={resend}>
            Resend code
          </Button>
        </div>
      </Form>
    )
  }

  return (
    <Form noValidate onSubmit={login}>
      <Controller
        name="username"
        control={control}
        render={({ field, fieldState }) => (
          <Form.Group className="mb-3" controlId="username">
            <Form.Label>Username</Form.Label>
            <Form.Control {...field} type="text" placeholder="Enter username" autoComplete="username" isInvalid={!!fieldState.error} />
            <Form.Control.Feedback type="invalid">{fieldState.error?.message}</Form.Control.Feedback>
          </Form.Group>
        )}
      />

      <Controller
        name="password"
        control={control}
        render={({ field, fieldState }) => (
          <Form.Group className="mb-3" controlId="password">
            <Form.Label>Password</Form.Label>
            <InputGroup hasValidation>
              <Form.Control
                {...field}
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter password"
                autoComplete="current-password"
                isInvalid={!!fieldState.error}
              />
              <Button variant="outline-secondary" onClick={() => setShowPassword((prev) => !prev)} aria-label="Show password">
                <IconifyIcon icon={showPassword ? 'solar:eye-closed-bold' : 'solar:eye-bold'} />
              </Button>
              <Form.Control.Feedback type="invalid">{fieldState.error?.message}</Form.Control.Feedback>
            </InputGroup>
          </Form.Group>
        )}
      />

      <div className="text-end mb-3">
        <Link href="/auth/forgot-password">Forgot password?</Link>
      </div>

      <div className="d-grid">
        <Button type="submit" variant="primary" disabled={loading}>
          {loading ? 'Signing In...' : 'Sign In'}
        </Button>
      </div>
    </Form>
  )
}

export default LoginForm
