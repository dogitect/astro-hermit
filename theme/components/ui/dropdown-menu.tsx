// Adapted from the shadcn/ui Base UI dropdown menu. See THIRD_PARTY_NOTICES.md.
import { Menu as MenuPrimitive } from '@base-ui/react/menu';

export const DropdownMenu = MenuPrimitive.Root;
export const DropdownMenuTrigger = MenuPrimitive.Trigger;
export const DropdownMenuRadioGroup = MenuPrimitive.RadioGroup;

type ContentProps = MenuPrimitive.Popup.Props &
  Pick<MenuPrimitive.Portal.Props, 'container'> &
  Pick<MenuPrimitive.Positioner.Props, 'align' | 'side' | 'sideOffset'>;

export function DropdownMenuContent({
  container,
  align = 'start',
  side = 'bottom',
  sideOffset = 4,
  ...props
}: ContentProps) {
  return (
    <MenuPrimitive.Portal container={container}>
      <MenuPrimitive.Positioner
        className="isolate z-50"
        align={align}
        side={side}
        sideOffset={sideOffset}
      >
        <MenuPrimitive.Popup
          data-slot="dropdown-menu-content"
          className="max-h-(--available-height) w-32 overflow-y-auto rounded-lg border border-line bg-page p-1 text-[13px] leading-5 text-body shadow-sm outline-hidden max-[1200px]:w-40 max-[1200px]:text-sm"
          {...props}
        />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  );
}

export function DropdownMenuRadioItem({ children, ...props }: MenuPrimitive.RadioItem.Props) {
  return (
    <MenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      closeOnClick
      className="flex min-h-[30px] cursor-default items-center justify-between gap-2 rounded-sm px-2 outline-hidden select-none data-highlighted:bg-wash data-highlighted:text-accent max-[1200px]:min-h-11 max-[1200px]:px-3"
      {...props}
    >
      {children}
      <MenuPrimitive.RadioItemIndicator
        data-slot="dropdown-menu-radio-item-indicator"
        className="pointer-events-none flex items-center text-accent"
      >
        <span className="icon icon-check text-sm" aria-hidden="true" />
      </MenuPrimitive.RadioItemIndicator>
    </MenuPrimitive.RadioItem>
  );
}
