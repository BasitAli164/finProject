"use client"

import { useEffect, useState } from "react"
import { getSettings, updateSettings, updateBillingSettings, getBillingSettings, getOtaSettings, getOtaPlatformSettings, updateOtaSettings, updateOtaPlatformSettings } from "@/lib/settings" // now uses socket.io
import { getHotelInfo, updateHotelInfo } from "@/lib/hotel"
import { toast } from "@/components/ui/use-toast"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { RequirePermission } from "@/components/RequirePermission"
import UserManagement from "./user_management"
import BillingSettings from "./billing-settings"
import OtaSettings from "./ota-settings"
import { reconnectSocket } from "@/lib/socket"

export function SettingsDashboard() {
  const [settings, setSettings] = useState<any | null>(null)
  const [hotel, setHotel] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [general, setGeneral] = useState({
    name: "",
    email: "",
    phone: "",
    website: "",
    address: "",
    timezone: "",
    currency: "",
    dateFormat: "",
    timeFormat: "",
    logo: "",
  })
  const [preferences, setPreferences] = useState({
    darkMode: false,
    notifications: false,
    language: "en",
    timezone: "est",
  })

  const hotelFieldMap: Record<string, string> = {
    "hotel-name": "name",
    "hotel-email": "email",
    "hotel-phone": "phone",
    "hotel-website": "website",
    "hotel-address": "address",
  };

  useEffect(() => {
    reconnectSocket()
    setLoading(true)
    Promise.all([
      getHotelInfo().catch(() => null),
      getSettings().catch(() => null),
    ])
      .then(([hotelData, settingsData]: [any, any]) => {
        if (hotelData) {
          setHotel(hotelData)
          setGeneral({
            name: hotelData.name || "",
            email: hotelData.email || "",
            phone: hotelData.phone || "",
            website: hotelData.website || "",
            address: hotelData.address || "",
            timezone: hotelData.timezone || "",
            currency: hotelData.currency || "",
            dateFormat: hotelData.dateFormat || "",
            timeFormat: hotelData.timeFormat || "",
            logo: hotelData.logo || "",
          })
        }
        if (settingsData) {
          setSettings(settingsData)
          setPreferences({
            darkMode: settingsData?.preferences?.darkMode ?? false,
            notifications: settingsData?.preferences?.notifications ?? false,
            language: settingsData?.preferences?.language || "en",
            timezone: settingsData?.preferences?.timezone || "est",
          })
          
        }

      })
      .catch(() => toast({ title: "Error", description: "Failed to load settings", variant: "destructive" }))
      .finally(() => setLoading(false))
  }, [])

  

  const handleGeneralChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    const field = hotelFieldMap[id] || id;
    setGeneral((prev) => ({ ...prev, [field]: value }));
  }

  const handlePreferencesChange = (key: string, value: any) => {
    setPreferences((prev) => ({ ...prev, [key]: value }))
  }

  const handleSaveGeneral = async () => {
    setSaving(true)
    try {
      const updated = await updateHotelInfo({ ...hotel, ...general })
      setHotel(updated)
      toast({ title: "Saved", description: "Hotel information updated" })
    } catch {
      toast({ title: "Error", description: "Failed to save changes", variant: "destructive" })
    } finally {
      setSaving(false)
    }
  }

  const handleSavePreferences = async () => {
    setSaving(true)
    try {
      await updateSettings({ ...settings, preferences: { ...settings.preferences, ...preferences } })
      toast({ title: "Saved", description: "Preferences updated" })
    } catch {
      toast({ title: "Error", description: "Failed to save preferences", variant: "destructive" })
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="p-8 text-center">Loading settings...</div>

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
      </div>
      <Tabs defaultValue="general" className="space-y-4">
        <TabsList>
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="users">Users & Roles</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
          {/* <TabsTrigger value="ota">OTA Integrations</TabsTrigger> */}
        </TabsList>
        <TabsContent value="general" className="space-y-4">
          <RequirePermission permission="view_settings">
          <Card>
            <CardHeader>
              <CardTitle>Hotel Information</CardTitle>
              <CardDescription>Basic information about your hotel</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="hotel-name">Hotel Name</Label>
                  <Input id="hotel-name" value={general.name} onChange={handleGeneralChange} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hotel-email">Email Address</Label>
                  <Input id="hotel-email" type="email" value={general.email} onChange={handleGeneralChange} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hotel-phone">Phone Number</Label>
                  <Input id="hotel-phone" value={general.phone} onChange={handleGeneralChange} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hotel-website">Website</Label>
                  <Input id="hotel-website" value={general.website} onChange={handleGeneralChange} />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="hotel-address">Address</Label>
                  <Textarea id="hotel-address" value={general.address} onChange={handleGeneralChange} />
                </div>
              </div>
            </CardContent>
            <CardFooter>
                <RequirePermission permission="edit_settings" mode="disable">
                  <Button onClick={handleSaveGeneral}>Save</Button>
                </RequirePermission>
            </CardFooter>
          </Card>
          {/* <Card>
            <CardHeader>
              <CardTitle>System Preferences</CardTitle>
              <CardDescription>Configure system-wide settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="dark-mode">Dark Mode</Label>
                  <p className="text-sm text-muted-foreground">Enable dark mode for the interface</p>
                </div>
                <Switch id="dark-mode" checked={preferences.darkMode} onCheckedChange={v => handlePreferencesChange("darkMode", v)} />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="notifications">Email Notifications</Label>
                  <p className="text-sm text-muted-foreground">Receive email notifications for important events</p>
                </div>
                <Switch id="notifications" checked={preferences.notifications} onCheckedChange={v => handlePreferencesChange("notifications", v)} />
              </div>
              <Separator />
              <div className="space-y-2">
                <Label htmlFor="language">Language</Label>
                <Select value={preferences.language} onValueChange={v => handlePreferencesChange("language", v)}>
                  <SelectTrigger id="language">
                    <SelectValue placeholder="Select language" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="es">Spanish</SelectItem>
                    <SelectItem value="fr">French</SelectItem>
                    <SelectItem value="de">German</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="timezone">Timezone</Label>
                <Select value={preferences.timezone} onValueChange={v => handlePreferencesChange("timezone", v)}>
                  <SelectTrigger id="timezone">
                    <SelectValue placeholder="Select timezone" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="est">Eastern Time (ET)</SelectItem>
                    <SelectItem value="cst">Central Time (CT)</SelectItem>
                    <SelectItem value="mst">Mountain Time (MT)</SelectItem>
                    <SelectItem value="pst">Pacific Time (PT)</SelectItem>
                    <SelectItem value="utc">UTC</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
            <CardFooter>
                <RequirePermission permission="edit_settings" mode="disable">
                  <Button onClick={handleSavePreferences}>Save Preferences</Button>
                </RequirePermission>
            </CardFooter>
          </Card> */}
          </RequirePermission>
        </TabsContent>
        <TabsContent value="users" className="space-y-4">
          <RequirePermission permission="view_users">
            <UserManagement />
          </RequirePermission>
        </TabsContent>
        <TabsContent value="billing" className="space-y-4">
          <RequirePermission permission="view_settings">
            <BillingSettings />
          </RequirePermission>
        </TabsContent>
        {/* <TabsContent value="ota" className="space-y-4">
          <RequirePermission permission="edit_settings">
            <OtaSettings />
          </RequirePermission>
        </TabsContent> */}
      </Tabs>
    </div>
  )
}
