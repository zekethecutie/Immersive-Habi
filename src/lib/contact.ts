/**
 * The single place contact details are declared. Everything on the site that
 * offers a way to reach the studio reads from here.
 *
 * CONTACT_EMAIL is empty on purpose. Putting a real address in it switches the
 * closing section, the nav sheet and the footer over from "not taking
 * enquiries" to a working mailto link. Until then the site says so plainly
 * rather than printing an address nobody reads.
 */
export const CONTACT_EMAIL = ''

export type Social = { label: string; href: string }

/** Public profiles that exist. No placeholder entries. */
export const SOCIALS: Social[] = []

export const CONTACT_READY = CONTACT_EMAIL.trim().length > 0
