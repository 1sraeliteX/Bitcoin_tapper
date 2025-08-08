import type React from "react"
export interface Upgrade {
  id: string
  name: string
  description: string
  cost: number
  maxLevel: number
  currentLevel: number
  icon: React.ReactNode
}
