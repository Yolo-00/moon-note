import {
  Calendar,
  ChartNoAxesColumn,
  Check,
  ChevronLeft,
  ChevronRight,
  createLucideIcon,
  Droplet,
  File,
  FileText,
  Heart,
  Loader,
  Lock,
  Plus,
  Search,
  Smile,
  Thermometer,
  User,
} from 'lucide-react'
import type { IconName as RecordIcon } from '../../records/define'
import css from './Icon.module.css'

/** 图标库里没有合适的体重秤和试纸，照同样的线条自己画 */
const Scale = createLucideIcon('scale', [
  [
    'path',
    {
      d: 'M5 4.500h14a1.500 1.500 0 0 1 1.500 1.500v12a1.500 1.500 0 0 1-1.500 1.500H5a1.500 1.500 0 0 1-1.500-1.500V6a1.500 1.500 0 0 1 1.500-1.500zM8 9a5.500 5.500 0 0 1 8 0l-2 2h-4z',
      key: 'a',
    },
  ],
])
const Strip = createLucideIcon('strip', [
  ['path', { d: 'M9 3.500h6v17H9zM9 9h6M9 12h6M9 15h6', key: 'a' }],
])

const ICONS = {
  drop: Droplet,
  heart: Heart,
  symptom: Loader,
  smile: Smile,
  note: FileText,
  scale: Scale,
  thermometer: Thermometer,
  strip: Strip,
  calendar: Calendar,
  chart: ChartNoAxesColumn,
  search: Search,
  person: User,
  plus: Plus,
  left: ChevronLeft,
  right: ChevronRight,
  lock: Lock,
  file: File,
  check: Check,
} satisfies Record<RecordIcon, unknown> & Record<string, unknown>

export type IconName = keyof typeof ICONS

/** 只作装饰，读屏不念；意思由旁边的文字或按钮名字说明 */
export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  const Part = ICONS[name]
  return <Part className={css.icon} size={size} strokeWidth={1.5} aria-hidden="true" />
}

/** 圆底图标；直径由 --disc 决定 */
export function Disc({ name, warm, size = 19 }: { name: IconName; warm: boolean; size?: number }) {
  return (
    <span className={`${css.disc} ${warm ? css.warm : ''}`}>
      <Icon name={name} size={size} />
    </span>
  )
}
