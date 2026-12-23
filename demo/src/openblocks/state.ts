import { create } from 'zustand'

// Demo preferences have no effect on credentials, transport or saved messages.
export const useBlocks = create(() => ({
  enabled: true,
  gallery: true,
}))
export const showGallery = (gallery: boolean) => useBlocks.setState({ gallery })
export const toggleBlocks = () => useBlocks.setState((state) => ({ enabled: !state.enabled }))
