import { useSettings } from '../services/settings.js'
import './projectLinks.css'

// GitHub, Twitter and Globe paths from Lucide 0.575.0 (ISC / MIT).
// The distribution includes its license in THIRD_PARTY_NOTICES.txt.
const links = [
  {
    label: 'XiaoDuoYa/openblocks-ui',
    href: 'https://github.com/XiaoDuoYa/openblocks-ui',
    icon: (
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4M9 18c-4.51 2-5-2-7-2" />
    ),
  },
  {
    label: '@xiaoduoya_',
    href: 'https://x.com/xiaoduoya_',
    icon: (
      <path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z" />
    ),
  },
  {
    label: 'heyxiaoduo.xyz',
    href: 'https://heyxiaoduo.xyz/',
    icon: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20" />
      </>
    ),
  },
] as const

export function ProjectLinks() {
  const zh = useSettings((s) => s.locale === 'zh-CN')
  return (
    <footer className="ob-links-footer">
      <nav className="ob-project-links" aria-label={zh ? '项目与作者' : 'Project and author'}>
        {links.map(({ label, href, icon }) => (
          <a key={href} href={href} target="_blank" rel="noopener noreferrer">
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="1.85"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            >
              {icon}
            </svg>
            <span>{label}</span>
          </a>
        ))}
      </nav>
    </footer>
  )
}
