export interface SponsoredTool {
  toolId: string;
  sponsorName: string;
  sponsorLogoUrl?: string;
  label: string; // "Sponsored by Razorpay"
  link: string;
  nofollow: boolean; // Always true for sponsor links
  activeUntil: string; // ISO date string
}

export const sponsoredTools: SponsoredTool[] = [
  // Example of a sponsorship definition:
  // {
  //   toolId: 'emi-calculator',
  //   sponsorName: 'Razorpay',
  //   label: 'Sponsored by Razorpay',
  //   link: 'https://razorpay.com',
  //   nofollow: true,
  //   activeUntil: '2027-01-01',
  // }
];

export function getActiveSponsorship(toolId: string): SponsoredTool | null {
  const sponsorship = sponsoredTools.find(s => s.toolId === toolId);
  if (!sponsorship) return null;

  const now = new Date();
  const activeUntil = new Date(sponsorship.activeUntil);
  return now < activeUntil ? sponsorship : null;
}
