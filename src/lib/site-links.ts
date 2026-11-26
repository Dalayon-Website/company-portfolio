export function isExternalSiteLink(href: string) {
  return /^https:\/\//i.test(href) && !/[\s\\]/.test(href) && URL.canParse(href);
}

export function isInternalSiteLink(href: string) {
  return href.startsWith('/') && !href.startsWith('//') && !/[\s\\]/.test(href);
}

export function isInquiryEmail(value: string) {
  return /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(value);
}
