'use client'

import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import { stateData } from '../data'
import { StatType } from '../types'
import { useGetProductEnquiriesQuery } from '@/store/productEnquiriesApi'
import { useGetProductsQuery } from '@/store/productsApi'
import { useGetContactQuery } from '@/store/contactApi'
import { useGetCareerFormQuery } from '@/store/careerForm'
import { useGetServicesQuery } from '@/store/servicesApi'
import { useGetOurClientsQuery } from '@/store/ourClientsApi'
import { useGetTeamQuery } from '@/store/teamApi'
import { useGetAwardsQuery } from '@/store/awardsApi'

// TODO: connect this to your role data from '@/store/roleApi'.
// Until then it returns true, so every card is visible to every role.
const useModuleAccess = () => {
  return (_module: string): boolean => true
}

const StatsCard = ({ amount, icon, name, bg }: StatType) => (
  <Col md={4}>
    <Card className="overflow-hidden border-1" style={{ backgroundColor: bg }}>
      <CardBody>
        <Row className="align-items-center">
          <Col xs={5}>
            <div className="avatar-md bg-white bg-opacity-75 rounded flex-centered">
              <IconifyIcon icon={icon} className="fs-24" />
            </div>
          </Col>
          <Col xs={7} className="text-end">
            <p className="text-dark mb-1 text-truncate">{name}</p>
            <h4 className="text-dark mt-1 mb-0">{amount}</h4>
          </Col>
        </Row>
      </CardBody>
    </Card>
  </Col>
)

// number -> itself, array -> length,
// object (e.g. { data: [] }, { products: [] }, { team: [] }) -> length of the first array found in it
const countOf = (src: any): number => {
  if (typeof src === 'number') return src
  if (Array.isArray(src)) return src.length
  if (src && typeof src === 'object') {
    const list = Object.values(src).find(Array.isArray) as unknown[] | undefined
    if (list) return list.length
  }
  return 0
}

const Stats = () => {
  const canView = useModuleAccess()

  // replace these keys with the module names used in your roles
  const access = {
    contacts: canView('contact'),
    jobs: canView('careerForm'),
    productEnquiries: canView('productEnquiries'),
    products: canView('products'),
    services: canView('services'),
    clients: canView('ourClients'),
    team: canView('team'),
    awards: canView('awards'),
  }

  // skip = no API call when the role has no access
  const { data: contacts, isLoading: loadingContacts } = useGetContactQuery(undefined, { skip: !access.contacts })
  const { data: jobs, isLoading: loadingJobs } = useGetCareerFormQuery(undefined, { skip: !access.jobs })
  const { data: productEnquiries, isLoading: loadingProductEnquiries } = useGetProductEnquiriesQuery(undefined, {
    skip: !access.productEnquiries,
  })
  const { data: products, isLoading: loadingProducts } = useGetProductsQuery(undefined, { skip: !access.products })
  const { data: services, isLoading: loadingServices } = useGetServicesQuery(undefined, { skip: !access.services })
  const { data: clients, isLoading: loadingClients } = useGetOurClientsQuery(undefined, { skip: !access.clients })
  const { data: team, isLoading: loadingTeam } = useGetTeamQuery(undefined, { skip: !access.team })
  const { data: awards, isLoading: loadingAwards } = useGetAwardsQuery(undefined, { skip: !access.awards })

  // keys must match `name` in data.ts
  const live: Record<string, { allowed: boolean; loading: boolean; value: number }> = {
    'Total Contact Enquiries': { allowed: access.contacts, loading: loadingContacts, value: countOf(contacts) },
    'Total Job Enquiries': { allowed: access.jobs, loading: loadingJobs, value: countOf(jobs) },
    'Total Product Enquiries': { allowed: access.productEnquiries, loading: loadingProductEnquiries, value: countOf(productEnquiries) },
    'Total Products': { allowed: access.products, loading: loadingProducts, value: countOf(products) },
    'Total Services': { allowed: access.services, loading: loadingServices, value: countOf(services) },
    'Total Clients': { allowed: access.clients, loading: loadingClients, value: countOf(clients) },
    'Total Team': { allowed: access.team, loading: loadingTeam, value: countOf(team) },
    'Total Awards': { allowed: access.awards, loading: loadingAwards, value: countOf(awards) },
  }

  // cards without a live entry keep their static amount
  const cards = stateData
    .filter((item) => live[item.name]?.allowed ?? true)
    .map((item) => {
      const entry = live[item.name]
      return { ...item, amount: entry ? (entry.loading ? '...' : entry.value.toLocaleString()) : item.amount }
    })

  return (
    <Col xxl={12}>
      <Row>
        <Col xs={12}>
          <div className="alert alert-primary text-truncate mb-3" role="alert">
            👋 Welcome to the Dashboard
          </div>
        </Col>
        {cards.map((item) => (
          <StatsCard key={item.name} {...item} />
        ))}
      </Row>
    </Col>
  )
}

export default Stats
