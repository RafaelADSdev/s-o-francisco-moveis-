import config from '@payload-config'
import { getPayload } from 'payload'

export async function cms() {
  return getPayload({ config })
}

