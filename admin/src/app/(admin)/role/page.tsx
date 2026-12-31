import React from 'react'
import PageTItle from '@/components/PageTItle'
import { Metadata } from 'next'
import Role from './components/Role'

export const metadata: Metadata = { title: 'Role Management' }

const RolePage = () => {
  return (
    <>
      <PageTItle title="Role Management" />
      <Role />
    </>
  )
}

export default RolePage
