import { presets, type Preset } from '@/app/url-state'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

export function RangePresets(props: {
  value: Preset
  onChange: (value: string) => void
}) {
  return (
    <>
      <Select value={props.value} onValueChange={props.onChange}>
        <SelectTrigger
          size="sm"
          aria-label="Date range"
          className="w-32 sm:hidden"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {presets.map((item) => (
            <SelectItem key={item.id} value={item.id}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        value={props.value}
        onValueChange={props.onChange}
        className="hidden sm:flex"
      >
        {presets.map((item) => (
          <ToggleGroupItem
            key={item.id}
            value={item.id}
            className="px-3 text-xs"
          >
            {item.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </>
  )
}
