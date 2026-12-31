import { FileTrigger } from 'react-aria-components'
import { Button } from '../Button/Button'

interface FilePickProps {
  label: string
  variant?: 'primary' | 'muted'
  onPick: (file: File) => void
}

export function FilePick({ label, variant = 'primary', onPick }: FilePickProps) {
  return (
    <FileTrigger
      acceptedFileTypes={['.json', 'application/json']}
      onSelect={(files) => {
        const file = files?.[0]
        if (file) onPick(file)
      }}
    >
      <Button variant={variant} wide={variant === 'primary'}>
        {label}
      </Button>
    </FileTrigger>
  )
}
