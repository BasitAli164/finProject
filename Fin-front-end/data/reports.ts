export interface RevenueReportData {
  date: string
  roomRevenue: number
  foodBeverageRevenue: number
  spaWellnessRevenue: number
  eventsRevenue: number
  otherRevenue: number
  totalRevenue: number
}

export interface OccupancyReportData {
  date: string
  standardOccupancy: number
  deluxeOccupancy: number
  suiteOccupancy: number
  presidentialOccupancy: number
  overallOccupancy: number
  roomNights: number
}

export interface GuestReportData {
  date: string
  newGuests: number
  returningGuests: number
  totalGuests: number
  averageStay: number
  averageSpend: number
}

export interface FinancialSummary {
  period: string
  revenue: number
  expenses: number
  profit: number
  profitMargin: number
  revPAR: number
  ADR: number
}

// Generate 90 days of dummy data
const generateReportData = () => {
  const revenueData: RevenueReportData[] = []
  const occupancyData: OccupancyReportData[] = []
  const guestData: GuestReportData[] = []
  const financialSummaries: FinancialSummary[] = []

  const startDate = new Date()
  startDate.setDate(startDate.getDate() - 90)

  for (let i = 0; i < 90; i++) {
    const currentDate = new Date(startDate)
    currentDate.setDate(currentDate.getDate() + i)
    const dateString = currentDate.toISOString().split("T")[0]

    // Weekend multiplier for higher weekend values
    const isWeekend = currentDate.getDay() === 0 || currentDate.getDay() === 6
    const weekendMultiplier = isWeekend ? 1.3 : 1

    // Seasonal multiplier (higher in middle of data range)
    const seasonalMultiplier = 1 + Math.sin((i / 90) * Math.PI) * 0.2

    // Revenue data
    const roomRevenue = Math.round((3000 + Math.random() * 1500) * weekendMultiplier * seasonalMultiplier)
    const foodBeverageRevenue = Math.round((1200 + Math.random() * 800) * weekendMultiplier * seasonalMultiplier)
    const spaWellnessRevenue = Math.round((600 + Math.random() * 400) * weekendMultiplier)
    const eventsRevenue = Math.round((400 + Math.random() * 1200) * seasonalMultiplier)
    const otherRevenue = Math.round(200 + Math.random() * 300)
    const totalRevenue = roomRevenue + foodBeverageRevenue + spaWellnessRevenue + eventsRevenue + otherRevenue

    revenueData.push({
      date: dateString,
      roomRevenue,
      foodBeverageRevenue,
      spaWellnessRevenue,
      eventsRevenue,
      otherRevenue,
      totalRevenue,
    })

    // Occupancy data
    const standardOccupancy = Math.min(
      100,
      Math.round((65 + Math.random() * 30) * weekendMultiplier * seasonalMultiplier),
    )
    const deluxeOccupancy = Math.min(
      100,
      Math.round((70 + Math.random() * 25) * weekendMultiplier * seasonalMultiplier),
    )
    const suiteOccupancy = Math.min(100, Math.round((60 + Math.random() * 35) * weekendMultiplier * seasonalMultiplier))
    const presidentialOccupancy = Math.min(
      100,
      Math.round((50 + Math.random() * 45) * weekendMultiplier * seasonalMultiplier),
    )
    const overallOccupancy = Math.round(
      (standardOccupancy * 25 + deluxeOccupancy * 15 + suiteOccupancy * 8 + presidentialOccupancy * 2) / 50,
    )
    const roomNights = Math.round(
      ((standardOccupancy * 25 + deluxeOccupancy * 15 + suiteOccupancy * 8 + presidentialOccupancy * 2) / 100) * 50,
    )

    occupancyData.push({
      date: dateString,
      standardOccupancy,
      deluxeOccupancy,
      suiteOccupancy,
      presidentialOccupancy,
      overallOccupancy,
      roomNights,
    })

    // Guest data
    const newGuests = Math.round((15 + Math.random() * 25) * weekendMultiplier)
    const returningGuests = Math.round((10 + Math.random() * 15) * seasonalMultiplier)
    const totalGuests = newGuests + returningGuests
    const averageStay = 2 + Math.random() * 2
    const averageSpend = 150 + Math.random() * 250

    guestData.push({
      date: dateString,
      newGuests,
      returningGuests,
      totalGuests,
      averageStay,
      averageSpend,
    })
  }

  // Generate monthly financial summaries
  for (let i = 0; i < 3; i++) {
    const monthStart = i * 30
    const monthEnd = monthStart + 29

    const monthRevenue = revenueData.slice(monthStart, monthEnd + 1).reduce((sum, day) => sum + day.totalRevenue, 0)
    const expenses = monthRevenue * (0.6 + Math.random() * 0.1) // 60-70% expenses
    const profit = monthRevenue - expenses
    const profitMargin = (profit / monthRevenue) * 100

    const totalRoomNights = occupancyData.slice(monthStart, monthEnd + 1).reduce((sum, day) => sum + day.roomNights, 0)
    const revPAR = Math.round(monthRevenue / (50 * 30)) // Revenue per available room
    const ADR = Math.round(monthRevenue / totalRoomNights) // Average daily rate

    const monthDate = new Date(startDate)
    monthDate.setMonth(monthDate.getMonth() + i)
    const period = monthDate.toLocaleString("default", { month: "long", year: "numeric" })

    financialSummaries.push({
      period,
      revenue: monthRevenue,
      expenses,
      profit,
      profitMargin,
      revPAR,
      ADR,
    })
  }

  return {
    revenueData,
    occupancyData,
    guestData,
    financialSummaries,
  }
}

export const reportData = generateReportData()

export default reportData
