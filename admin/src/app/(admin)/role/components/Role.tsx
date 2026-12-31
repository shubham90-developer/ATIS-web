'use client'

import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { MENU_ITEMS } from '@/assets/data/menu-items'
import { IRole, roleApi } from '@/store/roleApi' // apna path check karo
import React, { useState } from 'react'
import { Alert, Button, Card, Col, Form, InputGroup, Modal, Row, Table } from 'react-bootstrap'

// ---------- types ----------
interface FormState {
  id: string
  role: string
  username: string
  email: string
  password: string
  status: boolean
  permissions: string[]
}

interface MenuNode {
  key: string
  label: string
  url?: string
  isTitle?: boolean
  children?: MenuNode[]
}

// ---------- routes and actions ----------
const getRoutes = (items: MenuNode[], parent = ''): { key: string; label: string }[] =>
  items.flatMap((item) => {
    if (item.isTitle) return []
    const label = parent ? `${parent} - ${item.label}` : item.label
    if (item.children?.length) return getRoutes(item.children, label)
    return item.url ? [{ key: item.key, label }] : []
  })

// role page sirf superadmin ka hai
const ROUTES = getRoutes(MENU_ITEMS).filter((r) => r.key !== 'role')

const ACTIONS = ['view', 'add', 'edit', 'delete'] as const
type Action = (typeof ACTIONS)[number]

// view = 'career', baaki = 'career:add'
const permissionKey = (route: string, action: Action) => (action === 'view' ? route : `${route}:${action}`)

const ALL_PERMISSIONS = ROUTES.flatMap((r) => ACTIONS.map((a) => permissionKey(r.key, a)))

const emptyForm: FormState = { id: '', role: '', username: '', email: '', password: '', status: true, permissions: [] }

// ---------- component ----------
const Role = () => {
  const { data: roles = [], isLoading, isError } = roleApi.useGetRolesQuery()
  const [createRole, { isLoading: isCreating }] = roleApi.useCreateRoleMutation()
  const [updateRole, { isLoading: isUpdating }] = roleApi.useUpdateRoleMutation()
  const [deleteRole, { isLoading: isDeleting }] = roleApi.useDeleteRoleMutation()

  const [form, setForm] = useState<FormState>(emptyForm)
  const [show, setShow] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const isEdit = Boolean(form.id)
  const isSaving = isCreating || isUpdating
  const allSelected = ALL_PERMISSIONS.length > 0 && ALL_PERMISSIONS.every((p) => form.permissions.includes(p))

  const openModal = (data: FormState) => {
    setForm(data)
    setError('')
    setShowPassword(false)
    setShow(true)
  }

  const openEdit = ({ _id, role, username, email = '', status, permissions }: IRole) =>
    openModal({ id: _id, role, username, email, password: '', status, permissions })

  const togglePermission = (route: string, action: Action) => {
    setForm((prev) => {
      const key = permissionKey(route, action)
      const next = new Set(prev.permissions)

      if (next.has(key)) {
        next.delete(key)
        // view hataya to add, edit, delete bhi hatao
        if (action === 'view') ACTIONS.forEach((a) => next.delete(permissionKey(route, a)))
      } else {
        next.add(key)
        next.add(route) // add, edit, delete ke liye view zaroori
      }

      return { ...prev, permissions: Array.from(next) }
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const { id, ...rest } = form
    const body = { ...rest, role: form.role.trim(), username: form.username.trim(), email: form.email.trim() }

    if (!body.role || !body.username) return setError('Role and username are required')
    if (body.username.length < 3) return setError('Username must be at least 3 characters')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) return setError('Enter a valid email')
    if ((!isEdit || body.password) && body.password.length < 8) return setError('Password must be at least 8 characters')
    if (!body.permissions.length) return setError('Select at least one permission')

    try {
      if (isEdit) await updateRole({ id, body }).unwrap()
      else await createRole(body).unwrap()
      setShow(false)
    } catch (err: any) {
      setError(err?.data?.message ?? 'Something went wrong')
    }
  }

  const handleDelete = async (item: IRole) => {
    if (!window.confirm(`Delete "${item.username}"?`)) return
    try {
      await deleteRole(item._id).unwrap()
    } catch (err: any) {
      window.alert(err?.data?.message ?? 'Delete failed')
    }
  }

  return (
    <>
      <Card>
        <Card.Header className="d-flex justify-content-between align-items-center">
          <h5 className="m-0">Roles</h5>
          <Button size="sm" onClick={() => openModal(emptyForm)}>
            + Add Role
          </Button>
        </Card.Header>

        <Card.Body>
          {isError && <Alert variant="danger">Could not load roles. Please login as super admin.</Alert>}

          <Table bordered hover responsive className="align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Sr No</th>
                <th>Role</th>
                <th>Username</th>
                <th>Email</th>
                <th>Password</th>
                <th>Status</th>
                <th style={{ minWidth: 300 }}>Permissions</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {roles.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center text-muted py-4">
                    {isLoading ? 'Loading...' : 'No roles found'}
                  </td>
                </tr>
              )}

              {roles.map((item, index) => (
                <tr key={item._id}>
                  <td>{index + 1}</td>
                  <td>{item.role}</td>
                  <td>{item.username}</td>
                  <td>{item.email || <span className="text-danger">Not set</span>}</td>
                  <td>••••••••</td>
                  <td>
                    <span className={`badge ${item.status ? 'bg-success' : 'bg-danger'}`}>{item.status ? 'Active' : 'Inactive'}</span>
                  </td>
                  <td>
                    {ROUTES.filter((r) => item.permissions.includes(r.key)).map((route) => (
                      <div key={route.key} className="small">
                        <span className="text-success">✓ {route.label}</span>
                        <span className="text-muted">
                          {' '}
                          ({ACTIONS.filter((a) => item.permissions.includes(permissionKey(route.key, a))).join(', ')})
                        </span>
                      </div>
                    ))}
                  </td>
                  <td>
                    <div className="d-flex gap-2">
                      <Button size="sm" variant="outline-primary" onClick={() => openEdit(item)}>
                        Edit
                      </Button>
                      <Button size="sm" variant="outline-danger" disabled={isDeleting} onClick={() => handleDelete(item)}>
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card.Body>
      </Card>

      <Modal show={show} onHide={() => setShow(false)} size="lg" centered scrollable>
        <Form noValidate onSubmit={handleSubmit} className="d-flex flex-column overflow-hidden">
          <Modal.Header closeButton>
            <Modal.Title>{isEdit ? 'Edit Role' : 'Add Role'}</Modal.Title>
          </Modal.Header>

          <Modal.Body className="overflow-auto">
            {error && <Alert variant="danger">{error}</Alert>}

            <Row className="g-3">
              <Col md={6}>
                <Form.Label>Role</Form.Label>
                <Form.Control value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="Enter role" />
              </Col>
              <Col md={6}>
                <Form.Label>Username</Form.Label>
                <Form.Control
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  placeholder="Enter username"
                  autoComplete="off"
                />
              </Col>
              <Col md={6}>
                <Form.Label>Email (for login code)</Form.Label>
                <Form.Control
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Enter email"
                  autoComplete="off"
                />
              </Col>
              <Col md={6}>
                <Form.Label>Password</Form.Label>
                <InputGroup>
                  <Form.Control
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder={isEdit ? 'Leave blank to keep current' : 'Enter password'}
                    autoComplete="new-password"
                  />
                  <Button variant="outline-secondary" onClick={() => setShowPassword((prev) => !prev)} aria-label="Show or hide password">
                    <IconifyIcon icon={showPassword ? 'solar:eye-closed-bold' : 'solar:eye-bold'} />
                  </Button>
                </InputGroup>
              </Col>
              <Col md={6}>
                <Form.Label>Status</Form.Label>
                <Form.Check
                  type="switch"
                  id="role-status"
                  label={form.status ? 'Active' : 'Inactive'}
                  checked={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.checked })}
                />
              </Col>

              <Col xs={12}>
                <div className="d-flex justify-content-between mb-2">
                  <h6 className="m-0">Permissions</h6>
                  <Form.Check
                    id="select-all"
                    label="Select All"
                    checked={allSelected}
                    onChange={() => setForm({ ...form, permissions: allSelected ? [] : ALL_PERMISSIONS })}
                  />
                </div>

                <Table bordered responsive size="sm" className="align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Page</th>
                      {ACTIONS.map((action) => (
                        <th key={action} className="text-center text-capitalize">
                          {action}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ROUTES.map((route) => (
                      <tr key={route.key}>
                        <td>{route.label}</td>
                        {ACTIONS.map((action) => (
                          <td key={action} className="text-center">
                            <Form.Check
                              inline
                              className="m-0"
                              aria-label={`${route.label} ${action}`}
                              checked={form.permissions.includes(permissionKey(route.key, action))}
                              onChange={() => togglePermission(route.key, action)}
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Col>
            </Row>
          </Modal.Body>

          <Modal.Footer>
            <Button variant="light" onClick={() => setShow(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? 'Saving...' : isEdit ? 'Update' : 'Save'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </>
  )
}

export default Role
