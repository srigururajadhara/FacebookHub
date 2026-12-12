import { Button, Dialog, Portal, Text } from '@chakra-ui/react'

interface ConfirmDeleteProps {
  open: boolean
  busy: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function ConfirmDelete({ open, busy, onCancel, onConfirm }: ConfirmDeleteProps) {
  return (
    <Dialog.Root
      open={open}
      role="alertdialog"
      placement="center"
      onOpenChange={(e) => {
        if (!e.open) onCancel()
      }}
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content mx="4">
            <Dialog.Header>
              <Dialog.Title>Delete response?</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Text>This permanently removes the response and its sentiment analysis.</Text>
            </Dialog.Body>
            <Dialog.Footer>
              <Button variant="outline" onClick={onCancel}>
                Cancel
              </Button>
              <Button colorPalette="red" loading={busy} onClick={onConfirm}>
                Delete
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
