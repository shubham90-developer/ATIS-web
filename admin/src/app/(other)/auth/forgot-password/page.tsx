import { Metadata } from 'next'
import ForgotPassword from './components/ForgotPassword'

export const metadata: Metadata = { title: 'Forgot Password' }

const page = () => {
  return <ForgotPassword />
}

export default page
