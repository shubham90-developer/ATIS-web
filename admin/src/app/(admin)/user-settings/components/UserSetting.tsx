'use client'

import React, { useEffect, useState } from 'react'
import { Card, CardBody, CardHeader, CardTitle, Col, Row } from 'react-bootstrap'
import { toast } from 'react-toastify'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useChangeCredentialsMutation, useGetMeQuery } from '@/store/roleApi'

const initialFormData = {
  currentPassword: '',
  newUsername: '',
  newEmail: '',
  newPassword: '',
  confirmPassword: '',
}

const UserSetting = () => {
  const { data: user, isLoading, isError } = useGetMeQuery()
  const [changeCredentials, { isLoading: isSubmitting }] = useChangeCredentialsMutation()
  const [formData, setFormData] = useState(initialFormData)
  // which password fields are currently visible
  const [visible, setVisible] = useState<Record<string, boolean>>({})

  const currentUsername = user?.username ?? ''

  const currentEmail = user?.email ?? ''

  useEffect(() => {
    if (currentEmail) setFormData((prev) => ({ ...prev, newEmail: currentEmail }))
  }, [currentEmail])

  useEffect(() => {
    if (currentUsername) setFormData((prev) => ({ ...prev, newUsername: currentUsername }))
  }, [currentUsername])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    const newUsername = formData.newUsername.trim().toLowerCase()
    const usernameChanged = !!newUsername && newUsername !== currentUsername
    const newEmail = formData.newEmail.trim().toLowerCase()
    const emailChanged = !!newEmail && newEmail !== currentEmail
    const passwordChanged = !!formData.newPassword

    if (!formData.currentPassword) return void toast.error('Please enter your current password')
    if (!usernameChanged && !emailChanged && !passwordChanged) return void toast.error('Change your username, email or password')
    if (usernameChanged && newUsername.length < 3) return void toast.error('Username must be at least 3 characters')
    if (passwordChanged && formData.newPassword.length < 8) return void toast.error('New password must be at least 8 characters')
    if (formData.newPassword !== formData.confirmPassword) return void toast.error('New password and confirm password do not match')

    try {
      // only send what actually changed
      const updated = await changeCredentials({
        currentPassword: formData.currentPassword,
        ...(usernameChanged && { newUsername }),
        ...(emailChanged && { newEmail }),
        ...(passwordChanged && { newPassword: formData.newPassword }),
      }).unwrap()

      localStorage.setItem('user', JSON.stringify(updated))
      toast.success('Credentials updated successfully')
      setFormData((prev) => ({ ...prev, currentPassword: '', newPassword: '', confirmPassword: '' }))
      setVisible({})
    } catch (error: any) {
      toast.error(error?.data?.message || 'Something went wrong')
    }
  }

  if (isLoading) {
    return (
      <div className="py-5 text-center">
        <div className="spinner-border text-primary" />
        <div className="mt-2">Loading profile...</div>
      </div>
    )
  }

  if (isError || !user) return <div className="alert alert-danger">Unable to load profile.</div>

  if (!user.isSuperAdmin) {
    return <div className="alert alert-warning">Only the superadmin can change username or password.</div>
  }

  const renderInput = (name: keyof typeof initialFormData, label: string, type: string, autoComplete: string, md = 12) => {
    const isPassword = type === 'password'
    const show = !!visible[name]

    return (
      <Col md={md}>
        <div className="mb-3">
          <label className="form-label" htmlFor={name}>
            {label}
          </label>
          <div className={isPassword ? 'input-group' : undefined}>
            <input
              id={name}
              type={isPassword && show ? 'text' : type}
              name={name}
              value={formData[name]}
              onChange={handleChange}
              className="form-control"
              autoComplete={autoComplete}
            />
            {isPassword && (
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => setVisible((prev) => ({ ...prev, [name]: !prev[name] }))}
                aria-label={`${show ? 'Hide' : 'Show'} ${label}`}>
                <IconifyIcon icon={show ? 'solar:eye-closed-broken' : 'solar:eye-broken'} className="fs-18" />
              </button>
            )}
          </div>
        </div>
      </Col>
    )
  }

  return (
    <Row>
      <Col xl={12}>
        <form onSubmit={onSubmit}>
          <Card>
            <CardHeader>
              <CardTitle as="h4" className="mb-0">
                Change Username, Email & Password
              </CardTitle>
            </CardHeader>
            <CardBody>
              <Row>
                {renderInput('currentPassword', 'Current Password', 'password', 'current-password')}
                {renderInput('newUsername', 'Username', 'text', 'off')}
                {renderInput('newEmail', 'Email (for login code)', 'email', 'off')}
                {renderInput('newPassword', 'New Password (leave blank to keep current)', 'password', 'new-password', 6)}
                {renderInput('confirmPassword', 'Confirm New Password', 'password', 'new-password', 6)}
                <Col md={12}>
                  <button type="submit" className="btn btn-primary px-4" disabled={isSubmitting}>
                    {isSubmitting ? 'Saving...' : 'Update Credentials'}
                  </button>
                </Col>
              </Row>
            </CardBody>
          </Card>
        </form>
      </Col>
    </Row>
  )
}

export default UserSetting
