'use client'

import IconifyIcon from '@/components/wrappers/IconifyIcon'
import SimplebarReactClient from '@/components/wrappers/SimplebarReactClient'
// adjust these two paths to match your project
import { useGetCareerFormQuery } from '@/store/careerForm'
import { useGetContactQuery } from '@/store/contactApi'
import Link from 'next/link'
import React, { useEffect, useState } from 'react'
import { Dropdown, DropdownItem, DropdownMenu, DropdownToggle } from 'react-bootstrap'

const STORAGE_KEY = 'notifications-cleared-at'

const Notifications = () => {
  // checks for new records every 30 seconds
  const { data: contacts = [] } = useGetContactQuery(undefined, { pollingInterval: 30000 })
  const { data: careers = [] } = useGetCareerFormQuery(undefined, { pollingInterval: 30000 })
  const [clearedAt, setClearedAt] = useState<number | null>(null)

  useEffect(() => {
    setClearedAt(Number(localStorage.getItem(STORAGE_KEY)) || 0)
  }, [])

  const allItems = [
    ...contacts.map((c) => ({
      id: c._id,
      from: c.fullName,
      content: c.message,
      time: new Date(c.createdAt ?? 0).getTime(),
      href: '/enquiries/contacts', // your contact page route
    })),
    ...careers.map((c) => ({
      id: c._id,
      from: c.fullName,
      content: `Applied for ${c.jobTitle?.title?.en ?? 'a job'}`,
      time: new Date(c.createdAt).getTime(),
      href: '/enquiries/careers', // your career page route
    })),
  ]

  const notifications = clearedAt === null ? [] : allItems.filter((item) => item.time > clearedAt).sort((a, b) => b.time - a.time)

  const clearAll = () => {
    if (!notifications.length) return
    const latest = notifications[0].time
    localStorage.setItem(STORAGE_KEY, String(latest))
    setClearedAt(latest)
  }

  return (
    <Dropdown className="topbar-item">
      <DropdownToggle as="a" type="button" className="topbar-button position-relative content-none" id="page-header-notifications-dropdown">
        <IconifyIcon icon="solar:bell-bing-bold-duotone" className="fs-24 align-middle" />
        {notifications.length > 0 && (
          <span className="position-absolute topbar-badge fs-10 translate-middle badge bg-danger rounded-pill">
            {notifications.length > 99 ? '99+' : notifications.length}
            <span className="visually-hidden">unread messages</span>
          </span>
        )}
      </DropdownToggle>

      <DropdownMenu className="py-0 dropdown-lg dropdown-menu-end" aria-labelledby="page-header-notifications-dropdown">
        <div className="p-3 border-bottom border-dashed d-flex justify-content-between align-items-center">
          <h6 className="m-0 fs-16 fw-semibold">Notifications</h6>
          <button type="button" className="btn btn-link p-0 text-dark text-decoration-underline" onClick={clearAll}>
            <small>Clear All</small>
          </button>
        </div>

        <SimplebarReactClient style={{ maxHeight: 280 }}>
          {notifications.length === 0 && <p className="text-muted text-center my-3">No new notifications</p>}

          {notifications.slice(0, 20).map((item) => (
            <DropdownItem key={item.id} as={Link} href={item.href} className="py-3 border-bottom text-wrap">
              <div className="d-flex">
                <div className="flex-shrink-0 avatar-sm me-2">
                  <span className="avatar-title bg-soft-info text-info fs-20 rounded-circle">{item.from.charAt(0).toUpperCase()}</span>
                </div>
                <div className="flex-grow-1 overflow-hidden">
                  <p className="mb-0 fw-semibold">{item.from}</p>
                  <p className="mb-0 text-truncate">{item.content}</p>
                  <small className="text-muted">{new Date(item.time).toLocaleString('en-GB')}</small>
                </div>
              </div>
            </DropdownItem>
          ))}
        </SimplebarReactClient>
      </DropdownMenu>
    </Dropdown>
  )
}

export default Notifications
