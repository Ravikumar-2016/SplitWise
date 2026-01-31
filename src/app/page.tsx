"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Trash2, Users, Calculator, DollarSign, UserCheck, UserX, Plus, Receipt, ArrowRight, Wallet, TrendingUp, TrendingDown, CheckCircle2, UserPlus, CreditCard } from "lucide-react"

interface Friend {
  id: string
  name: string
}

interface Payment {
  id: string
  friendId: string
  amount: number
  description: string
  date: string
  splitType: "all" | "selected"
  splitAmong: string[]
}

interface Settlement {
  name: string
  totalPaid: number
  shouldPay: number
  balance: number
}

interface SettlementStep {
  from: string
  to: string
  amount: number
}

const STORAGE_KEYS = {
  friends: "splitease-friends",
  payments: "splitease-payments",
}

export default function SplitEasePage() {
  const [friends, setFriends] = useState<Friend[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [newFriendName, setNewFriendName] = useState("")
  const [selectedFriend, setSelectedFriend] = useState("")
  const [paymentAmount, setPaymentAmount] = useState("")
  const [paymentDescription, setPaymentDescription] = useState("")
  const [splitType, setSplitType] = useState<"all" | "selected">("all")
  const [selectedFriends, setSelectedFriends] = useState<string[]>([])
  const [showSettlement, setShowSettlement] = useState(false)

  // Load data from localStorage on mount
  useEffect(() => {
    try {
      const savedFriends = localStorage.getItem(STORAGE_KEYS.friends)
      const savedPayments = localStorage.getItem(STORAGE_KEYS.payments)

      if (savedFriends) {
        const parsedFriends = JSON.parse(savedFriends)
        if (Array.isArray(parsedFriends)) {
          setFriends(parsedFriends)
        }
      }
      if (savedPayments) {
        const parsedPayments = JSON.parse(savedPayments)
        if (Array.isArray(parsedPayments)) {
          setPayments(parsedPayments)
        }
      }
    } catch (error) {
      console.error("Error loading data from localStorage:", error)
      // Reset to empty arrays if there's an error
      setFriends([])
      setPayments([])
    }
  }, [])

  // Save friends to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.friends, JSON.stringify(friends))
    } catch (error) {
      console.error("Error saving friends to localStorage:", error)
    }
  }, [friends])

  // Save payments to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.payments, JSON.stringify(payments))
    } catch (error) {
      console.error("Error saving payments to localStorage:", error)
    }
  }, [payments])

  const addFriend = () => {
    if (newFriendName.trim()) {
      const newFriend: Friend = {
        id: Date.now().toString(),
        name: newFriendName.trim(),
      }
      setFriends(prev => [...prev, newFriend])
      setNewFriendName("")
    }
  }

  const removeFriend = (friendId: string) => {
    setFriends(prev => prev.filter((f) => f.id !== friendId))
    setPayments(prev => prev.filter((p) => p.friendId !== friendId))
  }

  const toggleFriendSelection = (friendId: string) => {
    setSelectedFriends(prev =>
      prev.includes(friendId)
        ? prev.filter(id => id !== friendId)
        : [...prev, friendId]
    )
  }

  const selectAllFriends = () => {
    setSelectedFriends(friends.map(f => f.id))
  }

  const deselectAllFriends = () => {
    setSelectedFriends([])
  }

  const addPayment = () => {
    if (selectedFriend && paymentAmount && Number.parseFloat(paymentAmount) > 0) {
      // Determine who this payment should be split among
      const splitAmong = splitType === "all" 
        ? friends.map(f => f.id) 
        : selectedFriends.length > 0 ? selectedFriends : friends.map(f => f.id)

      const newPayment: Payment = {
        id: Date.now().toString(),
        friendId: selectedFriend,
        amount: Number.parseFloat(paymentAmount),
        description: paymentDescription.trim() || "Payment",
        date: new Date().toLocaleDateString(),
        splitType,
        splitAmong,
      }
      setPayments(prev => [...prev, newPayment])
      setSelectedFriend("")
      setPaymentAmount("")
      setPaymentDescription("")
      setSplitType("all")
      setSelectedFriends([])
    }
  }

  const removePayment = (paymentId: string) => {
    setPayments(prev => prev.filter((p) => p.id !== paymentId))
  }

  const calculateSettlement = (): Settlement[] => {
    // Add null checks to prevent the error
    if (!friends || !Array.isArray(friends) || friends.length === 0) return []
    if (!payments || !Array.isArray(payments)) return []

    // Calculate how much each person should pay based on the payments they're included in
    const friendShares = new Map<string, number>()
    
    // Initialize with zero
    friends.forEach(friend => {
      friendShares.set(friend.id, 0)
    })

    // Calculate each person's share from all payments
    payments.forEach(payment => {
      // Ensure splitAmong is defined and has length
      const validSplitAmong = payment.splitAmong && Array.isArray(payment.splitAmong) && payment.splitAmong.length > 0 
        ? payment.splitAmong 
        : friends.map(f => f.id)
      
      const sharePerPerson = payment.amount / validSplitAmong.length
      validSplitAmong.forEach(friendId => {
        const currentShare = friendShares.get(friendId) || 0
        friendShares.set(friendId, currentShare + sharePerPerson)
      })
    })

    // Calculate how much each person actually paid
    const friendPayments = new Map<string, number>()
    friends.forEach(friend => {
      friendPayments.set(friend.id, 0)
    })
    
    payments.forEach(payment => {
      const currentPayment = friendPayments.get(payment.friendId) || 0
      friendPayments.set(payment.friendId, currentPayment + payment.amount)
    })

    return friends.map((friend) => {
      const totalPaid = friendPayments.get(friend.id) || 0
      const shouldPay = friendShares.get(friend.id) || 0
      const balance = totalPaid - shouldPay

      return {
        name: friend.name,
        totalPaid,
        shouldPay,
        balance,
      }
    })
  }

  const generateSettlementSteps = (settlement: Settlement[]): SettlementStep[] => {
    if (!settlement || !Array.isArray(settlement)) return []

    const creditors = settlement.filter(s => s.balance > 0.01)
      .sort((a, b) => b.balance - a.balance)
    const debtors = settlement.filter(s => s.balance < -0.01)
      .map(d => ({ ...d, balance: Math.abs(d.balance) }))
      .sort((a, b) => b.balance - a.balance)

    const steps: SettlementStep[] = []
    let creditorIndex = 0
    let debtorIndex = 0

    while (creditorIndex < creditors.length && debtorIndex < debtors.length) {
      const creditor = creditors[creditorIndex]
      const debtor = debtors[debtorIndex]
      const amount = Math.min(creditor.balance, debtor.balance)

      steps.push({
        from: debtor.name,
        to: creditor.name,
        amount: amount
      })

      creditor.balance -= amount
      debtor.balance -= amount

      if (creditor.balance < 0.01) creditorIndex++
      if (debtor.balance < 0.01) debtorIndex++
    }

    return steps
  }

  const getFriendName = (friendId: string) => {
    return friends.find((f) => f.id === friendId)?.name || "Unknown"
  }

  // Safe calculation with error handling
  const settlement = calculateSettlement()
  const settlementSteps = generateSettlementSteps(settlement)
  const totalAmount = payments.reduce((sum, payment) => sum + (payment?.amount || 0), 0)

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-50">
      {/* Decorative Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-pink-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20" />
      </div>

      <div className="relative container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <header className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600 to-pink-600 shadow-lg shadow-purple-500/30 mb-4">
            <Wallet className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-5xl font-bold mb-3 bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 bg-clip-text text-transparent">
            SplitEase
          </h1>
          <p className="text-lg text-slate-600 max-w-md mx-auto">
            Split expenses effortlessly with friends. Track payments, settle debts, stay fair.
          </p>
        </header>

        {/* Stats Bar */}
        {(friends.length > 0 || payments.length > 0) && (
          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-4 border border-white/50 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center">
                  <Users className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-800">{friends.length}</p>
                  <p className="text-xs text-slate-500">Friends</p>
                </div>
              </div>
            </div>
            <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-4 border border-white/50 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-pink-100 flex items-center justify-center">
                  <Receipt className="w-5 h-5 text-pink-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-800">{payments.length}</p>
                  <p className="text-xs text-slate-500">Payments</p>
                </div>
              </div>
            </div>
            <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-4 border border-white/50 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
                  <DollarSign className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-800">${totalAmount.toFixed(0)}</p>
                  <p className="text-xs text-slate-500">Total Spent</p>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Add Friends Section */}
          <Card className="bg-white/70 backdrop-blur-sm border-white/50 shadow-xl shadow-purple-500/5 overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border-b border-purple-100/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center shadow-lg shadow-purple-500/30">
                  <UserPlus className="w-5 h-5 text-white" />
                </div>
                <div>
                  <CardTitle className="text-slate-800">Add Friends</CardTitle>
                  <CardDescription className="text-slate-500">Build your expense group</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Enter friend's name..."
                  value={newFriendName}
                  onChange={(e) => setNewFriendName(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && addFriend()}
                  className="bg-white/50 border-slate-200 focus:border-purple-400 focus:ring-purple-400/20"
                />
                <Button 
                  onClick={addFriend} 
                  disabled={!newFriendName.trim()}
                  className="bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 shadow-lg shadow-purple-500/30 px-6"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Add
                </Button>
              </div>

              <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
                {friends && friends.length > 0 ? (
                  friends.map((friend, index) => (
                    <div 
                      key={friend.id} 
                      className="flex items-center justify-between p-3 bg-gradient-to-r from-slate-50 to-purple-50/50 rounded-xl border border-slate-100 group hover:border-purple-200 transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-white font-semibold text-sm shadow-sm">
                          {friend.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium text-slate-700">{friend.name}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFriend(friend.id)}
                        className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-600 hover:bg-red-50 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
                      <Users className="w-8 h-8 text-slate-400" />
                    </div>
                    <p className="text-slate-500 text-sm">No friends added yet</p>
                    <p className="text-slate-400 text-xs mt-1">Start by adding people to split with</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Add Payment Section */}
          <Card className="bg-white/70 backdrop-blur-sm border-white/50 shadow-xl shadow-pink-500/5 overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-pink-500/10 to-orange-500/10 border-b border-pink-100/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-orange-500 flex items-center justify-center shadow-lg shadow-pink-500/30">
                  <CreditCard className="w-5 h-5 text-white" />
                </div>
                <div>
                  <CardTitle className="text-slate-800">Log Payment</CardTitle>
                  <CardDescription className="text-slate-500">Record who paid and how much</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Label className="text-slate-600 text-sm font-medium mb-2 block">Who paid?</Label>
                  <Select value={selectedFriend} onValueChange={setSelectedFriend}>
                    <SelectTrigger className="bg-white/50 border-slate-200 focus:border-pink-400 focus:ring-pink-400/20">
                      <SelectValue placeholder="Select a friend" />
                    </SelectTrigger>
                    <SelectContent>
                      {friends && friends.map((friend) => (
                        <SelectItem key={friend.id} value={friend.id}>
                          <div className="flex items-center gap-2">
                            <div className="w-5 h-5 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-white text-xs">
                              {friend.name.charAt(0)}
                            </div>
                            {friend.name}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-slate-600 text-sm font-medium mb-2 block">Amount ($)</Label>
                  <Input
                    type="number"
                    placeholder="0.00"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    min="0"
                    step="0.01"
                    className="bg-white/50 border-slate-200 focus:border-pink-400 focus:ring-pink-400/20"
                  />
                </div>

                <div>
                  <Label className="text-slate-600 text-sm font-medium mb-2 block">Description</Label>
                  <Input
                    placeholder="e.g., Dinner"
                    value={paymentDescription}
                    onChange={(e) => setPaymentDescription(e.target.value)}
                    className="bg-white/50 border-slate-200 focus:border-pink-400 focus:ring-pink-400/20"
                  />
                </div>
              </div>

              <div>
                <Label className="text-slate-600 text-sm font-medium mb-2 block">Split among</Label>
                <div className="flex gap-2 mb-3">
                  <Button
                    type="button"
                    variant={splitType === "all" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSplitType("all")}
                    className={splitType === "all" 
                      ? "bg-gradient-to-r from-pink-500 to-orange-500 hover:from-pink-600 hover:to-orange-600 border-0" 
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"}
                  >
                    <Users className="w-4 h-4 mr-1" />
                    Everyone
                  </Button>
                  <Button
                    type="button"
                    variant={splitType === "selected" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSplitType("selected")}
                    className={splitType === "selected" 
                      ? "bg-gradient-to-r from-pink-500 to-orange-500 hover:from-pink-600 hover:to-orange-600 border-0" 
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"}
                  >
                    <UserCheck className="w-4 h-4 mr-1" />
                    Select People
                  </Button>
                </div>

                {splitType === "selected" && (
                  <div className="space-y-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex gap-2 mb-2">
                      <Button type="button" variant="ghost" size="sm" onClick={selectAllFriends} className="text-xs text-slate-600 hover:text-purple-600">
                        <UserCheck className="w-3 h-3 mr-1" />
                        All
                      </Button>
                      <Button type="button" variant="ghost" size="sm" onClick={deselectAllFriends} className="text-xs text-slate-600 hover:text-purple-600">
                        <UserX className="w-3 h-3 mr-1" />
                        None
                      </Button>
                    </div>
                    <div className="max-h-24 overflow-y-auto space-y-1">
                      {friends && friends.map((friend) => (
                        <div key={friend.id} className="flex items-center space-x-2 py-1">
                          <Checkbox
                            id={`friend-${friend.id}`}
                            checked={selectedFriends.includes(friend.id)}
                            onCheckedChange={() => toggleFriendSelection(friend.id)}
                            className="border-slate-300 data-[state=checked]:bg-pink-500 data-[state=checked]:border-pink-500"
                          />
                          <label htmlFor={`friend-${friend.id}`} className="text-sm text-slate-600 cursor-pointer">
                            {friend.name}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <Button
                onClick={addPayment}
                disabled={!selectedFriend || !paymentAmount || Number.parseFloat(paymentAmount) <= 0}
                className="w-full bg-gradient-to-r from-pink-500 to-orange-500 hover:from-pink-600 hover:to-orange-600 shadow-lg shadow-pink-500/30 h-11"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Payment
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Payments List */}
        {payments && payments.length > 0 && (
          <Card className="mt-6 bg-white/70 backdrop-blur-sm border-white/50 shadow-xl overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border-b border-blue-100/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/30">
                    <Receipt className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-slate-800">Recent Payments</CardTitle>
                    <CardDescription className="text-slate-500">{payments.length} transactions recorded</CardDescription>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                {payments.map((payment, index) => (
                  <div 
                    key={payment.id} 
                    className="flex items-center justify-between p-4 bg-gradient-to-r from-slate-50 to-blue-50/30 rounded-xl border border-slate-100 group hover:border-blue-200 transition-all"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-cyan-400 flex items-center justify-center text-white font-semibold shadow-sm">
                        {getFriendName(payment.friendId).charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-800">{getFriendName(payment.friendId)}</span>
                          <span className="text-slate-400">•</span>
                          <span className="text-slate-600">{payment.description}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs text-slate-400">{payment.date}</span>
                          <span className="text-xs px-2 py-0.5 bg-purple-100 text-purple-600 rounded-full font-medium">
                            {payment.splitType === "all" ? "Everyone" : `${payment.splitAmong?.length || 0} people`}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xl font-bold text-emerald-600">${payment.amount.toFixed(2)}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removePayment(payment.id)}
                        className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-600 hover:bg-red-50 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Calculate Split Button */}
        {friends && friends.length > 0 && payments && payments.length > 0 && (
          <div className="mt-8 text-center">
            <Button
              onClick={() => setShowSettlement(!showSettlement)}
              size="lg"
              className="bg-gradient-to-r from-purple-600 via-pink-600 to-orange-500 hover:from-purple-700 hover:via-pink-700 hover:to-orange-600 text-white shadow-xl shadow-purple-500/30 px-8 h-14 text-lg"
            >
              <Calculator className="w-6 h-6 mr-3" />
              {showSettlement ? "Hide Settlement" : "Calculate Settlement"}
            </Button>
          </div>
        )}

        {/* Settlement Results */}
        {showSettlement && settlement && settlement.length > 0 && (
          <Card className="mt-8 bg-white/70 backdrop-blur-sm border-white/50 shadow-xl overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-cyan-500/10 border-b border-emerald-100/50">
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 shadow-lg shadow-emerald-500/30 mb-3">
                  <Calculator className="w-6 h-6 text-white" />
                </div>
                <CardTitle className="text-2xl text-slate-800">Settlement Summary</CardTitle>
                <CardDescription className="text-slate-500 mt-2">
                  Total expenses: <span className="text-2xl font-bold text-emerald-600">${totalAmount.toFixed(2)}</span>
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              {/* Individual Balances */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {settlement.map((person) => (
                  <div 
                    key={person.name} 
                    className={`p-4 rounded-2xl border-2 transition-all ${
                      person.balance >= 0.01 
                        ? 'bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-200' 
                        : person.balance <= -0.01 
                          ? 'bg-gradient-to-br from-red-50 to-orange-50 border-red-200' 
                          : 'bg-gradient-to-br from-slate-50 to-gray-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold shadow-sm ${
                        person.balance >= 0.01 
                          ? 'bg-gradient-to-br from-emerald-400 to-teal-400' 
                          : person.balance <= -0.01 
                            ? 'bg-gradient-to-br from-red-400 to-orange-400' 
                            : 'bg-gradient-to-br from-slate-400 to-gray-400'
                      }`}>
                        {person.name.charAt(0).toUpperCase()}
                      </div>
                      <h3 className="font-bold text-lg text-slate-800">{person.name}</h3>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between text-slate-600">
                        <span>Paid</span>
                        <span className="font-semibold">${person.totalPaid.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Fair share</span>
                        <span className="font-semibold">${person.shouldPay.toFixed(2)}</span>
                      </div>
                      <div className="h-px bg-slate-200 my-2" />
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1 font-medium">
                          {person.balance >= 0.01 ? (
                            <><TrendingUp className="w-4 h-4 text-emerald-500" /> Gets back</>
                          ) : person.balance <= -0.01 ? (
                            <><TrendingDown className="w-4 h-4 text-red-500" /> Owes</>
                          ) : (
                            <><CheckCircle2 className="w-4 h-4 text-slate-500" /> Settled</>
                          )}
                        </span>
                        <span className={`text-xl font-bold ${
                          person.balance >= 0.01 ? 'text-emerald-600' : 
                          person.balance <= -0.01 ? 'text-red-600' : 'text-slate-500'
                        }`}>
                          {Math.abs(person.balance) < 0.01 ? '✓' : `$${Math.abs(person.balance).toFixed(2)}`}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Settlement Guide */}
              {settlementSteps && settlementSteps.length > 0 && (
                <div className="mt-6 p-6 bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 rounded-2xl border border-purple-100">
                  <h3 className="font-bold text-lg text-slate-800 text-center mb-2">💸 How to Settle Up</h3>
                  <p className="text-sm text-slate-500 text-center mb-4">
                    Follow these transfers to balance everyone out
                  </p>
                  <div className="space-y-3">
                    {settlementSteps.map((step, index) => (
                      <div 
                        key={index} 
                        className="flex items-center justify-between p-4 bg-white/80 rounded-xl border border-white shadow-sm"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-red-400 to-orange-400 flex items-center justify-center text-white font-semibold shadow-sm">
                            {step.from.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-semibold text-slate-700">{step.from}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full">
                            <span className="text-white font-bold">${step.amount.toFixed(2)}</span>
                          </div>
                          <ArrowRight className="w-5 h-5 text-slate-400" />
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-slate-700">{step.to}</span>
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-teal-400 flex items-center justify-center text-white font-semibold shadow-sm">
                            {step.to.charAt(0).toUpperCase()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Empty State */}
        {(!friends || friends.length === 0) && (
          <Card className="mt-8 bg-white/70 backdrop-blur-sm border-white/50 shadow-xl overflow-hidden">
            <CardContent className="py-16 text-center">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center mx-auto mb-6">
                <Wallet className="w-10 h-10 text-purple-500" />
              </div>
              <h3 className="text-2xl font-bold text-slate-800 mb-2">Welcome to SplitEase!</h3>
              <p className="text-slate-500 max-w-md mx-auto mb-6">
                The easiest way to split expenses with friends. Add people to your group, log payments, and see exactly who owes what.
              </p>
              <div className="flex items-center justify-center gap-8 text-sm text-slate-400">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-purple-100 flex items-center justify-center">
                    <span className="text-purple-600 font-bold text-xs">1</span>
                  </div>
                  Add friends
                </div>
                <ArrowRight className="w-4 h-4" />
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-pink-100 flex items-center justify-center">
                    <span className="text-pink-600 font-bold text-xs">2</span>
                  </div>
                  Log payments
                </div>
                <ArrowRight className="w-4 h-4" />
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-emerald-100 flex items-center justify-center">
                    <span className="text-emerald-600 font-bold text-xs">3</span>
                  </div>
                  Settle up
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Footer */}
        <footer className="mt-12 text-center text-sm text-slate-400">
          <p>Made with 💜 • Data stored locally in your browser</p>
        </footer>
      </div>
    </div>
  )
}
