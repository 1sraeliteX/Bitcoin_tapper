"use client"

import type React from "react"
import type { Upgrade } from "@/types/upgrade"

import { useState, useEffect, useCallback } from "react"
import {
  Coins,
  Zap,
  Trophy,
  Wallet,
  Target,
  Menu,
  X,
  TrendingUp,
  Clock,
  Users,
  User,
  ArrowUpRight,
  ArrowDownLeft,
  Copy,
  Camera,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface GameState {
  coins: number
  totalTaps: number
  tapValue: number
  autoTappers: number
  autoTapperLevel: number
  tapValueLevel: number
  lastLoginDate: string
  streakDays: number
  achievements: string[]
  prestigeLevel: number
  prestigeMultiplier: number
  level: number
  dailyTaps: number
  dailyTapLimit: number
  lastTapResetDate: string
  adBoostEndTime: number
  referralBonuses: number
  canCashOut: boolean
}

interface UserProfile {
  walletAddress: string
  displayName: string
  profilePicture: string
  totalEarned: number
  joinDate: string
  isWalletConnected: boolean
}

const INITIAL_STATE: GameState = {
  coins: 0,
  totalTaps: 0,
  tapValue: 2,
  autoTappers: 0,
  autoTapperLevel: 0,
  tapValueLevel: 0,
  lastLoginDate: "",
  streakDays: 0,
  achievements: [],
  prestigeLevel: 0,
  prestigeMultiplier: 1,
  level: 1,
  dailyTaps: 0,
  dailyTapLimit: 1000,
  lastTapResetDate: "",
  adBoostEndTime: 0,
  referralBonuses: 0,
  canCashOut: false,
}

const INITIAL_PROFILE: UserProfile = {
  walletAddress: "",
  displayName: "",
  profilePicture: "",
  totalEarned: 0,
  joinDate: "",
  isWalletConnected: false,
}

const ACHIEVEMENTS = [
  { id: "first_tap", name: "First Tap", description: "Tap your first coin", requirement: 1, icon: "🎯" },
  { id: "hundred_taps", name: "Century", description: "Reach 100 taps", requirement: 100, icon: "💯" },
  { id: "thousand_taps", name: "Millennium", description: "Reach 1,000 taps", requirement: 1000, icon: "🏆" },
  { id: "ten_thousand_taps", name: "Legend", description: "Reach 10,000 taps", requirement: 10000, icon: "👑" },
  { id: "first_upgrade", name: "Upgrader", description: "Purchase your first upgrade", requirement: 1, icon: "⚡" },
  { id: "week_streak", name: "Dedicated", description: "Maintain a 7-day streak", requirement: 7, icon: "🔥" },
]

const LEVEL_PROGRESSION = [
  { level: 1, satsPerTap: 2, dailyLimit: 1000 },
  { level: 2, satsPerTap: 3, dailyLimit: 1200 },
  { level: 3, satsPerTap: 3, dailyLimit: 1400 },
  { level: 4, satsPerTap: 4, dailyLimit: 1600 },
  { level: 5, satsPerTap: 5, dailyLimit: 1800 },
  { level: 6, satsPerTap: 5, dailyLimit: 2000 },
  { level: 7, satsPerTap: 6, dailyLimit: 2200 },
  { level: 8, satsPerTap: 6, dailyLimit: 2300 },
  { level: 9, satsPerTap: 7, dailyLimit: 2400 },
  { level: 10, satsPerTap: 7, dailyLimit: 2500 },
]

const CASHOUT_THRESHOLD = 50000
const BTC_PRICE_USD = 50000

export default function CoinTapperGame() {
  const [currentScreen, setCurrentScreen] = useState<"onboarding" | "game" | "profile" | "dashboard">("onboarding")
  const [showWalletModal, setShowWalletModal] = useState(false)
  const [showDepositModal, setShowDepositModal] = useState(false)
  const [showWithdrawModal, setShowWithdrawModal] = useState(false)
  const [showBoostPopup, setShowBoostPopup] = useState(false)
  const [showReferralCode, setShowReferralCode] = useState(false)
  const [userReferralCode] = useState(() => {
    return "BTC" + Math.random().toString(36).substr(2, 6).toUpperCase()
  })
  const [gameState, setGameState] = useState<GameState>(INITIAL_STATE)
  const [userProfile, setUserProfile] = useState<UserProfile>(INITIAL_PROFILE)
  const [showSidebar, setShowSidebar] = useState(false)
  const [activeTab, setActiveTab] = useState<"shop" | "achievements" | "leaderboard">("shop")
  const [tapAnimation, setTapAnimation] = useState(false)
  const [floatingCoins, setFloatingCoins] = useState<Array<{ id: number; x: number; y: number }>>([])
  const [coinAnimationId, setCoinAnimationId] = useState(0)

  // Load saved data
  useEffect(() => {
    const savedGame = localStorage.getItem("coinTapperGame")
    const savedProfile = localStorage.getItem("userProfile")

    if (savedProfile) {
      const profile = JSON.parse(savedProfile)
      setUserProfile(profile)
      if (profile.isWalletConnected) {
        setCurrentScreen("game")
      }
    }

    if (savedGame) {
      const parsedState = JSON.parse(savedGame)
      setGameState(parsedState)

      const today = new Date().toDateString()
      const lastLogin = new Date(parsedState.lastLoginDate).toDateString()
      const yesterday = new Date(Date.now() - 86400000).toDateString()

      if (lastLogin === today) {
        // Same day, no change
      } else if (lastLogin === yesterday) {
        const newStreakDays = Math.min(parsedState.streakDays + 1, 10)
        setGameState((prev) => ({
          ...prev,
          streakDays: newStreakDays,
          lastLoginDate: today,
        }))
      } else {
        setGameState((prev) => ({
          ...prev,
          streakDays: 1,
          lastLoginDate: today,
        }))
      }

      if (parsedState.lastTapResetDate !== today) {
        setGameState((prev) => ({
          ...prev,
          dailyTaps: 0,
          lastTapResetDate: today,
        }))
      }
    } else {
      const today = new Date().toDateString()
      setGameState((prev) => ({
        ...prev,
        lastLoginDate: today,
        streakDays: 1,
        lastTapResetDate: today,
      }))
    }
  }, [])

  // Save data
  useEffect(() => {
    localStorage.setItem("coinTapperGame", JSON.stringify(gameState))
  }, [gameState])

  useEffect(() => {
    localStorage.setItem("userProfile", JSON.stringify(userProfile))
  }, [userProfile])

  useEffect(() => {
    if (gameState.autoTappers > 0) {
      const interval = setInterval(() => {
        setGameState((prev) => ({
          ...prev,
          coins: prev.coins + prev.autoTappers * prev.prestigeMultiplier,
        }))
      }, 1000)
      return () => clearInterval(interval)
    }
  }, [gameState.autoTappers, gameState.prestigeMultiplier])

  useEffect(() => {
    ACHIEVEMENTS.forEach((achievement) => {
      if (!gameState.achievements.includes(achievement.id)) {
        let shouldUnlock = false

        switch (achievement.id) {
          case "first_tap":
          case "hundred_taps":
          case "thousand_taps":
          case "ten_thousand_taps":
            shouldUnlock = gameState.totalTaps >= achievement.requirement
            break
          case "first_upgrade":
            shouldUnlock = gameState.tapValueLevel > 0 || gameState.autoTapperLevel > 0
            break
          case "week_streak":
            shouldUnlock = gameState.streakDays >= achievement.requirement
            break
        }

        if (shouldUnlock) {
          setGameState((prev) => ({
            ...prev,
            achievements: [...prev.achievements, achievement.id],
          }))
        }
      }
    })
  }, [
    gameState.totalTaps,
    gameState.tapValueLevel,
    gameState.autoTapperLevel,
    gameState.streakDays,
    gameState.achievements,
  ])

  const connectWallet = (walletType: string) => {
    // Simulate wallet connection
    const mockAddress = `bc1q${Math.random().toString(36).substr(2, 39)}`
    setUserProfile({
      walletAddress: mockAddress,
      displayName: `Player${Math.floor(Math.random() * 9999)}`,
      profilePicture: `https://api.dicebear.com/7.x/avataaars/svg?seed=${Math.random()}`,
      totalEarned: 0,
      joinDate: new Date().toISOString(),
      isWalletConnected: true,
    })
    setShowWalletModal(false)
    setCurrentScreen("game")
  }

  const handleTap = useCallback(
    (event: React.MouseEvent) => {
      if (gameState.dailyTaps >= gameState.dailyTapLimit) {
        setShowBoostPopup(true)
        return
      }

      const rect = event.currentTarget.getBoundingClientRect()
      const x = event.clientX - rect.left
      const y = event.clientY - rect.top

      const newCoin = { id: coinAnimationId, x, y }
      setFloatingCoins((prev) => [...prev, newCoin])
      setCoinAnimationId((prev) => prev + 1)

      setTimeout(() => {
        setFloatingCoins((prev) => prev.filter((coin) => coin.id !== newCoin.id))
      }, 1000)

      const streakMultiplier = 1 + (gameState.streakDays - 1) * 0.05
      const adBoostMultiplier = Date.now() < gameState.adBoostEndTime ? 2 : 1
      const earnedSats = Math.floor(gameState.tapValue * streakMultiplier * adBoostMultiplier)

      setGameState((prev) => {
        const newCoins = prev.coins + earnedSats
        const newDailyTaps = prev.dailyTaps + 1
        const newTotalTaps = prev.totalTaps + 1

        let newLevel = prev.level
        const nextLevelData = LEVEL_PROGRESSION.find((l) => l.level === prev.level + 1)
        if (nextLevelData && newTotalTaps >= prev.level * 1000) {
          newLevel = nextLevelData.level
        }

        const levelData = LEVEL_PROGRESSION.find((l) => l.level === newLevel) || LEVEL_PROGRESSION[0]

        return {
          ...prev,
          coins: newCoins,
          totalTaps: newTotalTaps,
          dailyTaps: newDailyTaps,
          level: newLevel,
          tapValue: levelData.satsPerTap,
          dailyTapLimit: levelData.dailyLimit,
          canCashOut: newCoins >= CASHOUT_THRESHOLD,
        }
      })

      // Update total earned
      setUserProfile((prev) => ({
        ...prev,
        totalEarned: prev.totalEarned + earnedSats,
      }))

      setTapAnimation(true)
      setTimeout(() => setTapAnimation(false), 150)
    },
    [
      gameState.tapValue,
      gameState.streakDays,
      gameState.dailyTaps,
      gameState.dailyTapLimit,
      gameState.adBoostEndTime,
      coinAnimationId,
    ],
  )

  const upgrades: Upgrade[] = [
    {
      id: "tap_value",
      name: "Tap Power",
      description: "Increase coins per tap",
      cost: Math.pow(2, gameState.tapValueLevel) * 10,
      maxLevel: 10,
      currentLevel: gameState.tapValueLevel,
      icon: <Zap className="w-4 h-4" />,
    },
    {
      id: "auto_tapper",
      name: "Auto Tapper",
      description: "Generates coins automatically",
      cost: Math.pow(3, gameState.autoTapperLevel) * 50,
      maxLevel: 15,
      currentLevel: gameState.autoTapperLevel,
      icon: <Target className="w-4 h-4" />,
    },
  ]

  const buyUpgrade = (upgradeId: string) => {
    const upgrade = upgrades.find((u) => u.id === upgradeId)
    if (!upgrade || gameState.coins < upgrade.cost || upgrade.currentLevel >= upgrade.maxLevel) return

    setGameState((prev) => {
      const newState = { ...prev, coins: prev.coins - upgrade.cost }

      if (upgradeId === "tap_value") {
        newState.tapValueLevel += 1
        newState.tapValue = Math.pow(2, newState.tapValueLevel)
      } else if (upgradeId === "auto_tapper") {
        newState.autoTapperLevel += 1
        newState.autoTappers = newState.autoTapperLevel
      }

      return newState
    })
  }

  const satsToBTC = (sats: number) => (sats / 100000000).toFixed(8)
  const satsToUSD = (sats: number) => ((sats / 100000000) * BTC_PRICE_USD).toFixed(2)

  const watchAd = () => {
    setGameState((prev) => ({
      ...prev,
      adBoostEndTime: Date.now() + 10 * 60 * 1000,
    }))
    alert("Ad watched! 2x tap rate for 10 minutes!")
  }

  const addReferral = () => {
    setShowReferralCode(true)
  }

  const handleReferralSubmit = (code: string) => {
    if (code && code !== userReferralCode) {
      setGameState((prev) => ({
        ...prev,
        coins: prev.coins + 500,
        referralBonuses: prev.referralBonuses + 1,
      }))
      alert("Referral bonus: +500 sats!")
      setShowReferralCode(false)
    } else {
      alert("Invalid referral code or you cannot use your own code!")
    }
  }

  const buyBoost = () => {
    alert("Redirecting to payment... (This is a simulation)")
    setGameState((prev) => ({
      ...prev,
      dailyTaps: 0,
      adBoostEndTime: Date.now() + 60 * 60 * 1000,
    }))
    setShowBoostPopup(false)
  }

  const cashOut = () => {
    if (gameState.coins >= CASHOUT_THRESHOLD) {
      const usdValue = satsToUSD(gameState.coins)
      alert(
        `Cashing out ${gameState.coins.toLocaleString()} sats (≈$${usdValue})!\n(This is a simulation - no real Bitcoin involved)`,
      )
      setGameState((prev) => ({
        ...prev,
        coins: 0,
        canCashOut: false,
      }))
    }
  }

  const handleDeposit = (amount: string) => {
    alert(`Deposit initiated: ${amount} sats\n(This is a simulation - no real transaction)`)
    setShowDepositModal(false)
  }

  const handleWithdraw = (address: string, amount: string) => {
    alert(`Withdrawal initiated: ${amount} sats to ${address}\n(This is a simulation - no real transaction)`)
    setShowWithdrawModal(false)
  }

  const earnedSatsPerTap = Math.floor(
    gameState.tapValue * (1 + (gameState.streakDays - 1) * 0.05) * (Date.now() < gameState.adBoostEndTime ? 2 : 1),
  )

  const dailyProgress = (gameState.dailyTaps / gameState.dailyTapLimit) * 100
  const nextLevelProgress = ((gameState.totalTaps % 1000) / 1000) * 100

  // Onboarding Screen
  if (currentScreen === "onboarding") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-400 via-yellow-400 to-amber-500 flex items-center justify-center p-4">
        <Card className="w-full max-w-md bg-white/95 backdrop-blur-sm">
          <CardContent className="p-8 text-center">
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-r from-yellow-400 to-orange-500 flex items-center justify-center">
              <span className="text-3xl font-bold">₿</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-800 mb-2">Welcome to Bitcoin Tapper</h1>
            <p className="text-gray-600 mb-6">Connect your wallet to start earning real satoshis by tapping!</p>

            <Button
              onClick={() => setShowWalletModal(true)}
              className="w-full bg-orange-500 hover:bg-orange-600 text-white mb-4"
            >
              <Wallet className="w-4 h-4 mr-2" />
              Connect Wallet
            </Button>

            <p className="text-xs text-gray-500">
              Your wallet is used to receive Bitcoin rewards. We never store your private keys.
            </p>
          </CardContent>
        </Card>

        {/* Wallet Connection Modal */}
        {showWalletModal && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <Card className="bg-white max-w-sm w-full">
              <CardHeader>
                <CardTitle className="text-center">Connect Your Wallet</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  onClick={() => connectWallet("MetaMask")}
                  className="w-full bg-orange-500 hover:bg-orange-600 text-white"
                >
                  🦊 MetaMask
                </Button>
                <Button
                  onClick={() => connectWallet("WalletConnect")}
                  className="w-full bg-blue-500 hover:bg-blue-600 text-white"
                >
                  🔗 WalletConnect
                </Button>
                <Button
                  onClick={() => connectWallet("Coinbase")}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                >
                  🔵 Coinbase Wallet
                </Button>
                <Button onClick={() => setShowWalletModal(false)} variant="outline" className="w-full">
                  Cancel
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    )
  }

  // Profile Screen
  if (currentScreen === "profile") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-400 via-yellow-400 to-amber-500">
        <div className="sticky top-0 z-50 bg-black/20 backdrop-blur-md border-b border-white/10">
          <div className="flex items-center justify-between p-4">
            <Button variant="ghost" onClick={() => setCurrentScreen("game")} className="text-white hover:bg-white/10">
              ← Back
            </Button>
            <h1 className="text-white font-bold text-lg">Profile</h1>
            <div className="w-16"></div>
          </div>
        </div>

        <div className="p-4 max-w-md mx-auto">
          <Card className="bg-white/10 backdrop-blur-sm border-white/20 mb-6">
            <CardContent className="p-6 text-center">
              <div className="relative mb-4">
                <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-r from-yellow-400 to-orange-500 flex items-center justify-center overflow-hidden">
                  {userProfile.profilePicture ? (
                    <img
                      src={userProfile.profilePicture || "/placeholder.svg"}
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-12 h-12 text-white" />
                  )}
                </div>
                <Button
                  size="sm"
                  className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 bg-white/20 hover:bg-white/30"
                >
                  <Camera className="w-4 h-4" />
                </Button>
              </div>

              <div className="space-y-4">
                <div>
                  <Label className="text-white/70 text-sm">Display Name</Label>
                  <Input
                    value={userProfile.displayName}
                    onChange={(e) => setUserProfile((prev) => ({ ...prev, displayName: e.target.value }))}
                    className="bg-white/10 border-white/20 text-white placeholder-white/50"
                    placeholder="Enter your name"
                  />
                </div>

                <div>
                  <Label className="text-white/70 text-sm">Wallet Address</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      value={userProfile.walletAddress}
                      readOnly
                      className="bg-white/10 border-white/20 text-white text-xs"
                    />
                    <Button
                      size="sm"
                      onClick={() => {
                        navigator.clipboard.writeText(userProfile.walletAddress)
                        alert("Address copied!")
                      }}
                      className="bg-white/20 hover:bg-white/30"
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <Card className="bg-white/10 border-white/20">
              <CardContent className="p-4 text-center">
                <div className="text-white/70 text-sm mb-1">Total Earned</div>
                <div className="text-white font-bold text-lg">{userProfile.totalEarned.toLocaleString()}</div>
                <div className="text-white/50 text-xs">satoshis</div>
              </CardContent>
            </Card>
            <Card className="bg-white/10 border-white/20">
              <CardContent className="p-4 text-center">
                <div className="text-white/70 text-sm mb-1">Level</div>
                <div className="text-white font-bold text-lg">{gameState.level}</div>
                <div className="text-white/50 text-xs">current</div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Card className="bg-white/10 border-white/20">
              <CardContent className="p-4 text-center">
                <div className="text-white/70 text-sm mb-1">Streak</div>
                <div className="text-white font-bold text-lg">🔥 {gameState.streakDays}</div>
                <div className="text-white/50 text-xs">days</div>
              </CardContent>
            </Card>
            <Card className="bg-white/10 border-white/20">
              <CardContent className="p-4 text-center">
                <div className="text-white/70 text-sm mb-1">Total Taps</div>
                <div className="text-white font-bold text-lg">{gameState.totalTaps.toLocaleString()}</div>
                <div className="text-white/50 text-xs">lifetime</div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  // Dashboard Screen
  if (currentScreen === "dashboard") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-400 via-yellow-400 to-amber-500">
        <div className="sticky top-0 z-50 bg-black/20 backdrop-blur-md border-b border-white/10">
          <div className="flex items-center justify-between p-4">
            <Button variant="ghost" onClick={() => setCurrentScreen("game")} className="text-white hover:bg-white/10">
              ← Back
            </Button>
            <h1 className="text-white font-bold text-lg">Dashboard</h1>
            <div className="w-16"></div>
          </div>
        </div>

        <div className="p-4 max-w-md mx-auto">
          {/* Balance Card */}
          <Card className="bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border-yellow-500/30 mb-6">
            <CardContent className="p-6 text-center">
              <div className="text-white/70 text-sm mb-2">Current Balance</div>
              <div className="text-3xl font-bold text-white mb-1">{gameState.coins.toLocaleString()}</div>
              <div className="text-yellow-200 text-sm mb-2">satoshis</div>
              <div className="text-white/70 text-lg">≈${satsToUSD(gameState.coins)}</div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <Button
              onClick={() => setShowDepositModal(true)}
              className="h-20 bg-green-600 hover:bg-green-700 text-white flex flex-col items-center justify-center"
            >
              <ArrowDownLeft className="w-6 h-6 mb-1" />
              Deposit
            </Button>
            <Button
              onClick={() => setShowWithdrawModal(true)}
              className="h-20 bg-blue-600 hover:bg-blue-700 text-white flex flex-col items-center justify-center"
            >
              <ArrowUpRight className="w-6 h-6 mb-1" />
              Withdraw
            </Button>
          </div>

          {/* Recent Activity */}
          <Card className="bg-white/10 border-white/20">
            <CardHeader>
              <CardTitle className="text-white text-lg">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between py-2 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center">
                    <ArrowDownLeft className="w-4 h-4 text-green-400" />
                  </div>
                  <div>
                    <div className="text-white text-sm">Tap Earnings</div>
                    <div className="text-white/50 text-xs">Today</div>
                  </div>
                </div>
                <div className="text-green-400 font-semibold">+{gameState.dailyTaps * earnedSatsPerTap}</div>
              </div>

              <div className="flex items-center justify-between py-2 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center">
                    <Zap className="w-4 h-4 text-blue-400" />
                  </div>
                  <div>
                    <div className="text-white text-sm">Streak Bonus</div>
                    <div className="text-white/50 text-xs">{gameState.streakDays} days</div>
                  </div>
                </div>
                <div className="text-blue-400 font-semibold">+{Math.round((gameState.streakDays - 1) * 5)}%</div>
              </div>

              <div className="flex items-center justify-between py-2">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-purple-500/20 flex items-center justify-center">
                    <Users className="w-4 h-4 text-purple-400" />
                  </div>
                  <div>
                    <div className="text-white text-sm">Referral Bonus</div>
                    <div className="text-white/50 text-xs">{gameState.referralBonuses} friends</div>
                  </div>
                </div>
                <div className="text-purple-400 font-semibold">+{gameState.referralBonuses * 500}</div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Deposit Modal */}
        {showDepositModal && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <Card className="bg-white max-w-sm w-full">
              <CardHeader>
                <CardTitle className="text-center">Deposit Satoshis</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <div className="w-32 h-32 mx-auto mb-4 bg-gray-100 rounded-lg flex items-center justify-center">
                    <div className="text-xs text-gray-500 text-center">
                      QR Code
                      <br />
                      Placeholder
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mb-4">
                    Send Bitcoin to this address to deposit satoshis into your game wallet:
                  </p>
                  <div className="bg-gray-100 p-3 rounded text-xs font-mono break-all">
                    bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Amount (satoshis)</Label>
                  <Input placeholder="Enter amount..." />
                </div>
                <div className="flex gap-3">
                  <Button onClick={() => setShowDepositModal(false)} variant="outline" className="flex-1">
                    Cancel
                  </Button>
                  <Button
                    onClick={() => handleDeposit("10000")}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                  >
                    Confirm
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Withdraw Modal */}
        {showWithdrawModal && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <Card className="bg-white max-w-sm w-full">
              <CardHeader>
                <CardTitle className="text-center">Withdraw Satoshis</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Bitcoin Address</Label>
                  <Input placeholder="bc1q..." />
                </div>
                <div className="space-y-2">
                  <Label>Amount (satoshis)</Label>
                  <Input placeholder="Enter amount..." />
                  <p className="text-xs text-gray-500">Available: {gameState.coins.toLocaleString()} sats</p>
                </div>
                <div className="bg-yellow-50 p-3 rounded text-xs text-yellow-800">
                  ⚠️ Withdrawals are processed within 24 hours. Network fees apply.
                </div>
                <div className="flex gap-3">
                  <Button onClick={() => setShowWithdrawModal(false)} variant="outline" className="flex-1">
                    Cancel
                  </Button>
                  <Button
                    onClick={() => handleWithdraw("bc1q...", "5000")}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    Withdraw
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    )
  }

  // Main Game Screen
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-400 via-yellow-400 to-amber-500">
      {/* Mobile Header */}
      <div className="lg:hidden sticky top-0 z-50 bg-black/20 backdrop-blur-md border-b border-white/10">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-r from-yellow-400 to-orange-500 flex items-center justify-center overflow-hidden">
              {userProfile.profilePicture ? (
                <img
                  src={userProfile.profilePicture || "/placeholder.svg"}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xl font-bold">₿</span>
              )}
            </div>
            <div>
              <div className="text-white font-bold text-lg">{gameState.coins.toLocaleString()}</div>
              <div className="text-white/70 text-xs">≈${satsToUSD(gameState.coins)}</div>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowSidebar(!showSidebar)}
            className="text-white hover:bg-white/10"
          >
            {showSidebar ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
        </div>
      </div>

      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <div className="hidden lg:block w-80 bg-black/20 backdrop-blur-md border-r border-white/10">
          <div className="p-6 border-b border-white/10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-r from-yellow-400 to-orange-500 flex items-center justify-center overflow-hidden">
                {userProfile.profilePicture ? (
                  <img
                    src={userProfile.profilePicture || "/placeholder.svg"}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-2xl font-bold">₿</span>
                )}
              </div>
              <div>
                <h1 className="text-white font-bold text-xl">Bitcoin Tapper</h1>
                <p className="text-white/70 text-sm">{userProfile.displayName}</p>
              </div>
            </div>

            {/* Balance Card */}
            <Card className="bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border-yellow-500/30">
              <CardContent className="p-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-white mb-1">{gameState.coins.toLocaleString()}</div>
                  <div className="text-yellow-200 text-sm mb-2">satoshis</div>
                  <div className="text-white/70 text-lg">≈${satsToUSD(gameState.coins)}</div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Navigation */}
          <div className="p-6 border-b border-white/10">
            <div className="space-y-2">
              <Button
                onClick={() => setCurrentScreen("profile")}
                variant="ghost"
                className="w-full justify-start text-white hover:bg-white/10"
              >
                <User className="w-4 h-4 mr-2" />
                Profile
              </Button>
              <Button
                onClick={() => setCurrentScreen("dashboard")}
                variant="ghost"
                className="w-full justify-start text-white hover:bg-white/10"
              >
                <TrendingUp className="w-4 h-4 mr-2" />
                Dashboard
              </Button>
            </div>
          </div>

          {/* Stats */}
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Card className="bg-white/10 border-white/20">
                <CardContent className="p-3 text-center">
                  <div className="text-white/70 text-xs mb-1">Level</div>
                  <div className="text-white font-bold text-lg">{gameState.level}</div>
                </CardContent>
              </Card>
              <Card className="bg-white/10 border-white/20">
                <CardContent className="p-3 text-center">
                  <div className="text-white/70 text-xs mb-1">Streak</div>
                  <div className="text-white font-bold text-lg flex items-center justify-center gap-1">
                    🔥 {gameState.streakDays}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Daily Progress */}
            <Card className="bg-white/10 border-white/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-white/70 text-sm">Daily Taps</span>
                  <span className="text-white text-sm">
                    {gameState.dailyTaps}/{gameState.dailyTapLimit}
                  </span>
                </div>
                <Progress value={dailyProgress} className="h-2 bg-white/20" />
              </CardContent>
            </Card>

            {/* Level Progress */}
            <Card className="bg-white/10 border-white/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-white/70 text-sm">Level Progress</span>
                  <span className="text-white text-sm">{gameState.totalTaps % 1000}/1000</span>
                </div>
                <Progress value={nextLevelProgress} className="h-2 bg-white/20" />
              </CardContent>
            </Card>
          </div>

          {/* Action Buttons */}
          <div className="p-6 space-y-3">
            <Button
              onClick={watchAd}
              disabled={Date.now() < gameState.adBoostEndTime}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Zap className="w-4 h-4 mr-2" />
              {Date.now() < gameState.adBoostEndTime ? "Boost Active" : "Watch Ad (2x)"}
            </Button>
            <Button onClick={addReferral} className="w-full bg-green-600 hover:bg-green-700 text-white">
              <Users className="w-4 h-4 mr-2" />
              Add Referral (+500)
            </Button>
            <Button
              onClick={cashOut}
              disabled={!gameState.canCashOut}
              className={`w-full ${
                gameState.canCashOut ? "bg-orange-600 hover:bg-orange-700" : "bg-gray-600 cursor-not-allowed"
              } text-white`}
            >
              <Wallet className="w-4 h-4 mr-2" />
              Cash Out (50K sats)
            </Button>
          </div>
        </div>

        {/* Mobile Sidebar Overlay */}
        {showSidebar && (
          <div className="lg:hidden fixed inset-0 z-40 bg-black/50" onClick={() => setShowSidebar(false)}>
            <div
              className="absolute right-0 top-0 h-full w-80 bg-black/90 backdrop-blur-md"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-white font-bold text-lg">Menu</h2>
                  <Button variant="ghost" size="sm" onClick={() => setShowSidebar(false)} className="text-white">
                    <X className="w-5 h-5" />
                  </Button>
                </div>

                {/* Navigation */}
                <div className="space-y-3 mb-6">
                  <Button
                    onClick={() => {
                      setCurrentScreen("profile")
                      setShowSidebar(false)
                    }}
                    variant="ghost"
                    className="w-full justify-start text-white hover:bg-white/10"
                  >
                    <User className="w-4 h-4 mr-2" />
                    Profile
                  </Button>
                  <Button
                    onClick={() => {
                      setCurrentScreen("dashboard")
                      setShowSidebar(false)
                    }}
                    variant="ghost"
                    className="w-full justify-start text-white hover:bg-white/10"
                  >
                    <TrendingUp className="w-4 h-4 mr-2" />
                    Dashboard
                  </Button>
                </div>

                {/* Mobile Tabs */}
                <div className="flex gap-2 mb-6">
                  {(["shop", "achievements", "leaderboard"] as const).map((tab) => (
                    <Button
                      key={tab}
                      variant={activeTab === tab ? "default" : "ghost"}
                      size="sm"
                      onClick={() => setActiveTab(tab)}
                      className={`flex-1 ${activeTab === tab ? "bg-yellow-500 text-black" : "text-white"}`}
                    >
                      {tab === "shop" && <Zap className="w-4 h-4 mr-1" />}
                      {tab === "achievements" && <Trophy className="w-4 h-4 mr-1" />}
                      {tab === "leaderboard" && <TrendingUp className="w-4 h-4 mr-1" />}
                      {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </Button>
                  ))}
                </div>

                {/* Tab Content */}
                {activeTab === "shop" && (
                  <div className="space-y-4">
                    {upgrades.map((upgrade) => (
                      <Card key={upgrade.id} className="bg-white/10 border-white/20">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              {upgrade.icon}
                              <span className="text-white font-semibold">{upgrade.name}</span>
                            </div>
                            <Badge variant="secondary" className="bg-white/20 text-white">
                              {upgrade.currentLevel}/{upgrade.maxLevel}
                            </Badge>
                          </div>
                          <p className="text-white/70 text-sm mb-3">{upgrade.description}</p>
                          <Button
                            onClick={() => buyUpgrade(upgrade.id)}
                            disabled={gameState.coins < upgrade.cost || upgrade.currentLevel >= upgrade.maxLevel}
                            className="w-full bg-yellow-500 hover:bg-yellow-600 text-black"
                            size="sm"
                          >
                            <Coins className="w-4 h-4 mr-1" />
                            {upgrade.cost.toLocaleString()}
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}

                {activeTab === "achievements" && (
                  <div className="space-y-3">
                    {ACHIEVEMENTS.map((achievement) => (
                      <Card key={achievement.id} className="bg-white/10 border-white/20">
                        <CardContent className="p-3">
                          <div className="flex items-center gap-3">
                            <span className="text-2xl">{achievement.icon}</span>
                            <div className="flex-1">
                              <div className="text-white font-semibold text-sm">{achievement.name}</div>
                              <div className="text-white/70 text-xs">{achievement.description}</div>
                            </div>
                            {gameState.achievements.includes(achievement.id) && (
                              <Badge className="bg-green-500 text-white">✓</Badge>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}

                {activeTab === "leaderboard" && (
                  <div className="space-y-3">
                    <Card className="bg-white/10 border-white/20">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <span className="text-2xl">🥇</span>
                            <span className="text-white font-semibold">You</span>
                          </div>
                          <span className="text-white">{gameState.coins.toLocaleString()}</span>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="bg-white/10 border-white/20">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <span className="text-2xl">🥈</span>
                            <span className="text-white/70">Player2</span>
                          </div>
                          <span className="text-white/70">{Math.floor(gameState.coins * 0.8).toLocaleString()}</span>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="bg-white/10 border-white/20">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-center">
                          <div className="flex items-center gap-2">
                            <span className="text-2xl">🥉</span>
                            <span className="text-white/70">Player3</span>
                          </div>
                          <span className="text-white/70">{Math.floor(gameState.coins * 0.6).toLocaleString()}</span>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 flex flex-col">
          {/* Desktop Header */}
          <div className="hidden lg:block bg-black/20 backdrop-blur-md border-b border-white/10 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-white/70" />
                  <span className="text-white">
                    Daily: {gameState.dailyTaps}/{gameState.dailyTapLimit}
                  </span>
                </div>
                {Date.now() < gameState.adBoostEndTime && (
                  <Badge className="bg-blue-500 text-white animate-pulse">🚀 2x BOOST ACTIVE</Badge>
                )}
              </div>
              <div className="flex gap-3">
                <Button
                  onClick={watchAd}
                  disabled={Date.now() < gameState.adBoostEndTime}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Zap className="w-4 h-4 mr-2" />
                  {Date.now() < gameState.adBoostEndTime ? "Boost Active" : "Watch Ad"}
                </Button>
                <Button onClick={addReferral} className="bg-green-600 hover:bg-green-700 text-white">
                  <Users className="w-4 h-4 mr-2" />
                  Referral
                </Button>
                <Button
                  onClick={cashOut}
                  disabled={!gameState.canCashOut}
                  className={`${
                    gameState.canCashOut ? "bg-orange-600 hover:bg-orange-700" : "bg-gray-600 cursor-not-allowed"
                  } text-white`}
                >
                  <Wallet className="w-4 h-4 mr-2" />
                  Cash Out
                </Button>
              </div>
            </div>
          </div>

          {/* Game Area */}
          <div className="flex-1 flex items-center justify-center p-4 lg:p-8">
            <div className="w-full max-w-md lg:max-w-lg flex flex-col items-center">
              {/* Mobile Stats */}
              <div className="lg:hidden grid grid-cols-2 gap-3 mb-6 w-full">
                <Card className="bg-white/10 border-white/20">
                  <CardContent className="p-3 text-center">
                    <div className="text-white/70 text-xs mb-1">Level {gameState.level}</div>
                    <Progress value={nextLevelProgress} className="h-2 bg-white/20 mb-1" />
                    <div className="text-white text-xs">{gameState.totalTaps % 1000}/1000</div>
                  </CardContent>
                </Card>
                <Card className="bg-white/10 border-white/20">
                  <CardContent className="p-3 text-center">
                    <div className="text-white/70 text-xs mb-1">Daily Taps</div>
                    <Progress value={dailyProgress} className="h-2 bg-white/20 mb-1" />
                    <div className="text-white text-xs">
                      {gameState.dailyTaps}/{gameState.dailyTapLimit}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Tap Button - Centered */}
              <div className="relative mb-8 flex justify-center">
                <button
                  onClick={handleTap}
                  className={`relative w-56 h-56 sm:w-64 sm:h-64 lg:w-64 lg:h-64 rounded-full transform transition-all duration-150 hover:scale-105 active:scale-95 ${
                    tapAnimation ? "animate-pulse" : ""
                  }`}
                  style={{
                    background: `
                      radial-gradient(circle at 30% 30%, #ffd700 0%, #ffed4e 25%, #ffc107 50%, #ff8f00 75%, #e65100 100%),
                      conic-gradient(from 0deg, #ffd700, #ffed4e, #ffc107, #ff8f00, #ffd700)
                    `,
                    boxShadow: `
                      0 0 0 4px #b8860b,
                      0 0 0 8px #daa520,
                      0 0 0 12px #b8860b,
                      0 20px 40px rgba(0,0,0,0.4),
                      inset 0 8px 16px rgba(255,255,255,0.3),
                      inset 0 -8px 16px rgba(0,0,0,0.3)
                    `,
                    border: "4px solid #b8860b",
                  }}
                >
                  {/* Outer ring with notches */}
                  <div
                    className="absolute inset-2 rounded-full"
                    style={{
                      background:
                        "conic-gradient(from 0deg, #daa520 0deg, #b8860b 10deg, #daa520 20deg, #b8860b 30deg, #daa520 40deg, #b8860b 50deg, #daa520 60deg, #b8860b 70deg, #daa520 80deg, #b8860b 90deg, #daa520 100deg, #b8860b 110deg, #daa520 120deg, #b8860b 130deg, #daa520 140deg, #b8860b 150deg, #daa520 160deg, #b8860b 170deg, #daa520 180deg, #b8860b 190deg, #daa520 200deg, #b8860b 210deg, #daa520 220deg, #b8860b 230deg, #daa520 240deg, #b8860b 250deg, #daa520 260deg, #b8860b 270deg, #daa520 280deg, #b8860b 290deg, #daa520 300deg, #b8860b 310deg, #daa520 320deg, #b8860b 330deg, #daa520 340deg, #b8860b 350deg, #daa520 360deg)",
                      boxShadow: "inset 0 0 20px rgba(0,0,0,0.2)",
                    }}
                  />

                  {/* Inner coin face */}
                  <div
                    className="absolute inset-4 sm:inset-6 rounded-full flex items-center justify-center"
                    style={{
                      background: `
                        radial-gradient(circle at 35% 35%, #ffd700 0%, #ffed4e 30%, #ffc107 60%, #ff8f00 100%)
                      `,
                      boxShadow: `
                        inset 0 4px 8px rgba(255,255,255,0.4),
                        inset 0 -4px 8px rgba(0,0,0,0.2),
                        0 0 20px rgba(255,215,0,0.3)
                      `,
                      border: "2px solid #b8860b",
                    }}
                  >
                    {/* Bitcoin symbol */}
                    <div className="text-center">
                      <div
                        className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-1"
                        style={{
                          color: "#8b4513",
                          textShadow: `
                            2px 2px 4px rgba(0,0,0,0.3),
                            -1px -1px 2px rgba(255,255,255,0.3),
                            0 0 10px rgba(255,215,0,0.5)
                          `,
                          fontFamily: "serif",
                        }}
                      >
                        ₿
                      </div>
                      <div
                        className="text-xs font-bold tracking-wider"
                        style={{
                          color: "#8b4513",
                          textShadow: "1px 1px 2px rgba(0,0,0,0.3)",
                        }}
                      >
                        BITCOIN
                      </div>
                    </div>
                  </div>

                  {/* Floating coins */}
                  {floatingCoins.map((coin) => (
                    <div
                      key={coin.id}
                      className="absolute pointer-events-none z-10"
                      style={{
                        left: coin.x - 30,
                        top: coin.y - 20,
                        animation: "float-up-enhanced 1.5s ease-out forwards",
                      }}
                    >
                      <div
                        className="relative"
                        style={{
                          animation: "scale-bounce 0.3s ease-out forwards",
                        }}
                      >
                        <span
                          className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-wider select-none"
                          style={{
                            color: "#ffd700",
                            textShadow: `
                              3px 3px 0px #ff8f00,
                              -1px -1px 0px #ffed4e,
                              2px 2px 8px rgba(0,0,0,0.8),
                              0 0 20px rgba(255,215,0,0.8),
                              0 0 40px rgba(255,215,0,0.4)
                            `,
                            WebkitTextStroke: "2px #ff8f00",
                            filter: "drop-shadow(0 0 10px rgba(255,215,0,0.8))",
                          }}
                        >
                          +{earnedSatsPerTap}
                        </span>
                        <div
                          className="absolute -top-2 -right-2 text-xl sm:text-2xl"
                          style={{
                            animation: "sparkle 1s ease-out forwards",
                          }}
                        >
                          ✨
                        </div>
                      </div>
                    </div>
                  ))}
                </button>
              </div>

              {/* Tap Info - Centered */}
              <div className="text-center mb-6">
                <p className="text-white text-lg sm:text-xl font-bold mb-2">+{earnedSatsPerTap} sats per tap</p>
                <div className="flex items-center justify-center gap-4 text-sm text-white/70">
                  <span>Level {gameState.level}</span>
                  <span>•</span>
                  <span>🔥 {gameState.streakDays} day streak</span>
                </div>
                {Date.now() < gameState.adBoostEndTime && (
                  <Badge className="mt-2 bg-blue-500 text-white animate-pulse">🚀 2x BOOST ACTIVE</Badge>
                )}
              </div>

              {/* Mobile Action Buttons */}
              <div className="lg:hidden w-full grid grid-cols-1 gap-3">
                <Button
                  onClick={watchAd}
                  disabled={Date.now() < gameState.adBoostEndTime}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Zap className="w-4 h-4 mr-2" />
                  {Date.now() < gameState.adBoostEndTime ? "Boost Active" : "Watch Ad (2x)"}
                </Button>
                <div className="grid grid-cols-2 gap-3">
                  <Button onClick={addReferral} className="bg-green-600 hover:bg-green-700 text-white">
                    <Users className="w-4 h-4 mr-2" />
                    Referral
                  </Button>
                  <Button
                    onClick={cashOut}
                    disabled={!gameState.canCashOut}
                    className={`${
                      gameState.canCashOut ? "bg-orange-600 hover:bg-orange-700" : "bg-gray-600 cursor-not-allowed"
                    } text-white`}
                  >
                    <Wallet className="w-4 h-4 mr-2" />
                    Cash Out
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Boost Purchase Popup */}
      {showBoostPopup && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="bg-white max-w-sm w-full">
            <CardContent className="p-6 text-center">
              <div className="text-6xl mb-4">⚡</div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Daily Limit Reached!</h3>
              <p className="text-gray-600 mb-4">
                You've used all your daily taps. Get unlimited taps + 2x boost for 1 hour!
              </p>
              <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white p-4 rounded-lg mb-4">
                <div className="text-2xl font-bold">$1.99</div>
                <div className="text-sm">Unlimited Taps + 2x Boost</div>
              </div>
              <div className="flex gap-3">
                <Button onClick={() => setShowBoostPopup(false)} variant="outline" className="flex-1">
                  Maybe Later
                </Button>
                <Button onClick={buyBoost} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white">
                  Buy Now
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Referral Code Popup */}
      {showReferralCode && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="bg-white max-w-sm w-full">
            <CardContent className="p-6">
              <div className="text-center mb-4">
                <div className="text-4xl mb-2">🎁</div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">Referral System</h3>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Your Referral Code:</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={userReferralCode}
                      readOnly
                      className="flex-1 p-2 border border-gray-300 rounded bg-gray-50 text-center font-mono font-bold"
                    />
                    <Button
                      onClick={() => {
                        navigator.clipboard.writeText(userReferralCode)
                        alert("Referral code copied!")
                      }}
                      size="sm"
                      variant="outline"
                    >
                      Copy
                    </Button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Share this code to earn 500 sats per referral!</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Enter a Referral Code:</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Enter code..."
                      className="flex-1 p-2 border border-gray-300 rounded"
                      onKeyPress={(e) => {
                        if (e.key === "Enter") {
                          handleReferralSubmit((e.target as HTMLInputElement).value)
                        }
                      }}
                    />
                    <Button
                      onClick={(e) => {
                        const input = (e.target as HTMLElement).parentElement?.querySelector(
                          "input",
                        ) as HTMLInputElement
                        handleReferralSubmit(input.value)
                      }}
                      size="sm"
                      className="bg-green-600 hover:bg-green-700 text-white"
                    >
                      Submit
                    </Button>
                  </div>
                </div>
              </div>

              <Button onClick={() => setShowReferralCode(false)} variant="outline" className="w-full mt-4">
                Close
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      <style jsx>{`
        @keyframes float-up-enhanced {
          0% {
            opacity: 1;
            transform: translateY(0px) scale(0.8);
          }
          20% {
            opacity: 1;
            transform: translateY(-20px) scale(1.2);
          }
          100% {
            opacity: 0;
            transform: translateY(-80px) scale(0.6);
          }
        }
        
        @keyframes scale-bounce {
          0% {
            transform: scale(0.5);
          }
          50% {
            transform: scale(1.3);
          }
          100% {
            transform: scale(1);
          }
        }
        
        @keyframes sparkle {
          0% {
            opacity: 0;
            transform: scale(0) rotate(0deg);
          }
          50% {
            opacity: 1;
            transform: scale(1.5) rotate(180deg);
          }
          100% {
            opacity: 0;
            transform: scale(0.5) rotate(360deg);
          }
        }
      `}</style>
    </div>
  )
}
