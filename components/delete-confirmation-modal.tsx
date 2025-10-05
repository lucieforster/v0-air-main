"use client"

import { Button } from "@/components/ui/button"

interface DeleteConfirmationModalProps {
  isOpen: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function DeleteConfirmationModal({ isOpen, onConfirm, onCancel }: DeleteConfirmationModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-background border border-border/20 rounded-lg p-6 max-w-sm w-full mx-4 shadow-lg">
        <h3 className="text-sm font-medium text-foreground mb-2">Delete Item</h3>
        <p className="text-xs text-muted-foreground mb-4">
          Are you sure you want to delete this item? This action cannot be undone.
        </p>
        <div className="flex gap-2 justify-end">
          <Button
            onClick={onCancel}
            variant="outline"
            className="px-4 py-1.5 text-xs border-border/20 hover:bg-muted/50 bg-transparent"
          >
            Cancel
          </Button>
          <Button onClick={onConfirm} className="px-4 py-1.5 text-xs bg-red-500 hover:bg-red-600 text-white">
            Delete
          </Button>
        </div>
      </div>
    </div>
  )
}
